// Package pqtx implements the Pallas post-quantum transaction (EIP-2718
// type 0x50): key derivation, address derivation, encoding, signing,
// strict decoding and stateless verification.
//
// Spec: docs/specs/pq-transactions.md. It must stay byte-compatible with the
// JavaScript reference in reference/pq-tx; tests check both against the
// published vectors.
package pqtx

import (
	"bytes"
	"crypto/hkdf"
	"crypto/mldsa"
	"crypto/sha256"
	"encoding/binary"
	"errors"
	"fmt"
	"math/big"

	"golang.org/x/crypto/sha3"
)

const (
	TxType         = 0x50
	SchemeMLDSA65  = 0x01
	PublicKeySize  = 1952
	SignatureSize  = 3309
	AddressSize    = 20
	SigContext     = "PALLAS-TX-v1"
	signedFields   = 13
	maxAccountIdx  = 0x7fffffff
	storageKeySize = 32
)

var (
	authKeyDomain = []byte("PALLAS-AUTHKEY-v1")
	kdfSalt       = []byte("PALLAS-KDF-v1")
	maxNonce      = new(big.Int).Sub(new(big.Int).Lsh(big.NewInt(1), 64), big.NewInt(2)) // EIP-2681
)

// Error codes match the reference implementation.
var (
	ErrTxType        = errors.New("ERR_TX_TYPE")
	ErrDecode        = errors.New("ERR_DECODE")
	ErrChainID       = errors.New("ERR_CHAIN_ID")
	ErrNonce         = errors.New("ERR_NONCE")
	ErrFee           = errors.New("ERR_FEE")
	ErrAddress       = errors.New("ERR_ADDRESS")
	ErrScheme        = errors.New("ERR_SCHEME")
	ErrPublicKey     = errors.New("ERR_PUBLIC_KEY")
	ErrSignatureSize = errors.New("ERR_SIGNATURE_SIZE")
	ErrSenderBinding = errors.New("ERR_SENDER_BINDING")
	ErrSignature     = errors.New("ERR_SIGNATURE")
	ErrAccessList    = errors.New("ERR_ACCESS_LIST")
)

func wrap(code error, format string, a ...any) error {
	return fmt.Errorf("%w: %s", code, fmt.Sprintf(format, a...))
}

type AccessTuple struct {
	Address     [AddressSize]byte
	StorageKeys [][storageKeySize]byte
}

type Tx struct {
	ChainID              *big.Int
	Nonce                uint64
	MaxPriorityFeePerGas *big.Int
	MaxFeePerGas         *big.Int
	GasLimit             uint64
	To                   *[AddressSize]byte // nil = contract creation
	Value                *big.Int
	Data                 []byte
	AccessList           []AccessTuple
	From                 [AddressSize]byte
	Scheme               uint8
	PublicKey            []byte
	Signature            []byte
}

// ---- keys and addresses ----------------------------------------------------

func Keccak256(data ...[]byte) []byte {
	h := sha3.NewLegacyKeccak256()
	for _, d := range data {
		h.Write(d)
	}
	return h.Sum(nil)
}

// DeriveKeySeed returns the 32-byte FIPS 204 key-generation seed for an account.
func DeriveKeySeed(masterSeed []byte, index uint32) ([]byte, error) {
	if len(masterSeed) < 32 {
		return nil, errors.New("master seed must be at least 32 bytes")
	}
	if index > maxAccountIdx {
		return nil, errors.New("account index must be in [0, 2^31-1]")
	}
	info := binary.BigEndian.AppendUint32([]byte("ml-dsa-65/"), index)
	return hkdf.Key(sha256.New, masterSeed, kdfSalt, string(info), 32)
}

func KeyFromSeed(seed []byte) (*mldsa.PrivateKey, error) {
	return mldsa.NewPrivateKey(mldsa.MLDSA65(), seed)
}

func AuthKeyHash(scheme uint8, publicKey []byte) ([]byte, error) {
	if scheme != SchemeMLDSA65 {
		return nil, wrap(ErrScheme, "unsupported scheme %d", scheme)
	}
	if len(publicKey) != PublicKeySize {
		return nil, wrap(ErrPublicKey, "public key must be %d bytes", PublicKeySize)
	}
	return Keccak256(authKeyDomain, []byte{scheme}, publicKey), nil
}

func AddressOf(publicKey []byte) ([AddressSize]byte, error) {
	var a [AddressSize]byte
	h, err := AuthKeyHash(SchemeMLDSA65, publicKey)
	if err != nil {
		return a, err
	}
	copy(a[:], h[32-AddressSize:])
	return a, nil
}

// ---- encoding --------------------------------------------------------------

func (tx *Tx) unsignedItems() []item {
	to := []byte{}
	if tx.To != nil {
		to = tx.To[:]
	}
	al := make([]item, len(tx.AccessList))
	for i, t := range tx.AccessList {
		keys := make([]item, len(t.StorageKeys))
		for j, k := range t.StorageKeys {
			keys[j] = rlpString(clone(k[:]))
		}
		al[i] = rlpList(rlpString(clone(t.Address[:])), rlpList(keys...))
	}
	return []item{
		rlpUint(tx.ChainID),
		rlpUint(new(big.Int).SetUint64(tx.Nonce)),
		rlpUint(tx.MaxPriorityFeePerGas),
		rlpUint(tx.MaxFeePerGas),
		rlpUint(new(big.Int).SetUint64(tx.GasLimit)),
		rlpString(to),
		rlpUint(tx.Value),
		rlpString(tx.Data),
		rlpList(al...),
		rlpString(clone(tx.From[:])),
		rlpUint(new(big.Int).SetUint64(uint64(tx.Scheme))),
		rlpString(tx.PublicKey),
	}
}

// SigningMessage is the exact message M given to ML-DSA.Sign (ctx = SigContext).
func (tx *Tx) SigningMessage() []byte {
	return append([]byte{TxType}, encode(rlpList(tx.unsignedItems()...))...)
}

func (tx *Tx) Encode() []byte {
	return append([]byte{TxType}, encode(rlpList(append(tx.unsignedItems(), rlpString(tx.Signature))...))...)
}

func (tx *Tx) Hash() []byte { return Keccak256(tx.Encode()) }

// Sign fills scheme, public key and (if zero) from, then signs.
// deterministic=true sets rnd = 0 (FIPS 204), used only for test vectors.
func (tx *Tx) Sign(key *mldsa.PrivateKey, deterministic bool) error {
	tx.Scheme = SchemeMLDSA65
	tx.PublicKey = key.PublicKey().Bytes()
	if tx.From == ([AddressSize]byte{}) {
		addr, err := AddressOf(tx.PublicKey)
		if err != nil {
			return err
		}
		tx.From = addr
	}
	if err := tx.wellFormed(); err != nil {
		return err
	}
	opts := &mldsa.Options{Context: SigContext}
	var sig []byte
	var err error
	if deterministic {
		sig, err = key.SignDeterministic(tx.SigningMessage(), opts)
	} else {
		sig, err = key.Sign(nil, tx.SigningMessage(), opts)
	}
	if err != nil {
		return err
	}
	tx.Signature = sig
	return nil
}

// ---- decoding --------------------------------------------------------------

func Decode(encoded []byte) (*Tx, error) {
	if len(encoded) == 0 {
		return nil, wrap(ErrDecode, "empty input")
	}
	if encoded[0] != TxType {
		return nil, wrap(ErrTxType, "expected type 0x50, got 0x%02x", encoded[0])
	}
	root, err := decode(encoded[1:])
	if err != nil {
		return nil, wrap(ErrDecode, "%v", err)
	}
	if !root.isList || len(root.list) != signedFields {
		return nil, wrap(ErrDecode, "expected a list of %d fields", signedFields)
	}
	f := root.list
	for i, x := range f {
		if i != 8 && x.isList {
			return nil, wrap(ErrDecode, "field %d must be a byte string", i)
		}
	}
	tx := &Tx{}
	if tx.ChainID, err = uintField(f[0], 32, "chainId"); err != nil {
		return nil, err
	}
	nonce, err := uintField(f[1], 8, "nonce")
	if err != nil {
		return nil, err
	}
	if nonce.Cmp(maxNonce) > 0 {
		return nil, wrap(ErrNonce, "nonce exceeds 2^64-2")
	}
	tx.Nonce = nonce.Uint64()
	if tx.MaxPriorityFeePerGas, err = uintField(f[2], 32, "maxPriorityFeePerGas"); err != nil {
		return nil, err
	}
	if tx.MaxFeePerGas, err = uintField(f[3], 32, "maxFeePerGas"); err != nil {
		return nil, err
	}
	gas, err := uintField(f[4], 8, "gasLimit")
	if err != nil {
		return nil, err
	}
	tx.GasLimit = gas.Uint64()
	switch len(f[5].str) {
	case 0:
	case AddressSize:
		var to [AddressSize]byte
		copy(to[:], f[5].str)
		tx.To = &to
	default:
		return nil, wrap(ErrAddress, "to must be empty or 20 bytes")
	}
	if tx.Value, err = uintField(f[6], 32, "value"); err != nil {
		return nil, err
	}
	tx.Data = f[7].str
	if tx.AccessList, err = accessList(f[8]); err != nil {
		return nil, err
	}
	if len(f[9].str) != AddressSize {
		return nil, wrap(ErrAddress, "from must be 20 bytes")
	}
	copy(tx.From[:], f[9].str)
	scheme, err := uintField(f[10], 1, "scheme")
	if err != nil {
		return nil, err
	}
	tx.Scheme = uint8(scheme.Uint64())
	tx.PublicKey = f[11].str
	tx.Signature = f[12].str
	if err := tx.wellFormed(); err != nil {
		return nil, err
	}
	if len(tx.Signature) != SignatureSize {
		return nil, wrap(ErrSignatureSize, "signature must be %d bytes", SignatureSize)
	}
	// Final guard: re-encoding must reproduce the input exactly.
	if !bytes.Equal(tx.Encode(), encoded) {
		return nil, wrap(ErrDecode, "non-canonical encoding")
	}
	return tx, nil
}

func uintField(x item, maxBytes int, name string) (*big.Int, error) {
	if len(x.str) > maxBytes {
		return nil, wrap(ErrDecode, "%s longer than %d bytes", name, maxBytes)
	}
	if len(x.str) > 0 && x.str[0] == 0 {
		return nil, wrap(ErrDecode, "%s has a leading zero byte", name)
	}
	return new(big.Int).SetBytes(x.str), nil
}

func accessList(x item) ([]AccessTuple, error) {
	if !x.isList {
		return nil, wrap(ErrDecode, "accessList must be a list")
	}
	out := make([]AccessTuple, 0, len(x.list))
	for _, e := range x.list {
		if !e.isList || len(e.list) != 2 || e.list[0].isList || !e.list[1].isList {
			return nil, wrap(ErrDecode, "access list entry must be [address, [storageKeys]]")
		}
		if len(e.list[0].str) != AddressSize {
			return nil, wrap(ErrAccessList, "access list address must be 20 bytes")
		}
		var t AccessTuple
		copy(t.Address[:], e.list[0].str)
		for _, k := range e.list[1].list {
			if k.isList || len(k.str) != storageKeySize {
				return nil, wrap(ErrAccessList, "storage key must be 32 bytes")
			}
			var key [storageKeySize]byte
			copy(key[:], k.str)
			t.StorageKeys = append(t.StorageKeys, key)
		}
		out = append(out, t)
	}
	return out, nil
}

// ---- validation ------------------------------------------------------------

func (tx *Tx) wellFormed() error {
	if tx.ChainID == nil || tx.MaxPriorityFeePerGas == nil || tx.MaxFeePerGas == nil || tx.Value == nil {
		return wrap(ErrDecode, "missing integer field")
	}
	if new(big.Int).SetUint64(tx.Nonce).Cmp(maxNonce) > 0 {
		return wrap(ErrNonce, "nonce exceeds 2^64-2")
	}
	if tx.MaxPriorityFeePerGas.Cmp(tx.MaxFeePerGas) > 0 {
		return wrap(ErrFee, "maxPriorityFeePerGas exceeds maxFeePerGas")
	}
	if tx.Scheme != SchemeMLDSA65 {
		return wrap(ErrScheme, "unsupported signature scheme %d", tx.Scheme)
	}
	if len(tx.PublicKey) != PublicKeySize {
		return wrap(ErrPublicKey, "ML-DSA-65 public key must be %d bytes", PublicKeySize)
	}
	return nil
}

// Verify performs the stateless checks for chainID. registeredAuthKey is the
// KeyRegistry value for tx.From (nil or all-zero = never rotated).
func (tx *Tx) Verify(chainID *big.Int, registeredAuthKey []byte) error {
	if err := tx.wellFormed(); err != nil {
		return err
	}
	if tx.ChainID.Cmp(chainID) != 0 {
		return wrap(ErrChainID, "tx chainId %s != %s", tx.ChainID, chainID)
	}
	if len(tx.Signature) != SignatureSize {
		return wrap(ErrSignatureSize, "signature must be %d bytes", SignatureSize)
	}
	keyHash, err := AuthKeyHash(tx.Scheme, tx.PublicKey)
	if err != nil {
		return err
	}
	if len(registeredAuthKey) == 0 || bytes.Equal(registeredAuthKey, make([]byte, 32)) {
		if !bytes.Equal(keyHash[32-AddressSize:], tx.From[:]) {
			return wrap(ErrSenderBinding, "public key does not derive the sender address")
		}
	} else if !bytes.Equal(keyHash, registeredAuthKey) {
		return wrap(ErrSenderBinding, "public key does not match the registered auth key")
	}
	pk, err := mldsa.NewPublicKey(mldsa.MLDSA65(), tx.PublicKey)
	if err != nil {
		return wrap(ErrPublicKey, "%v", err)
	}
	if err := mldsa.Verify(pk, tx.SigningMessage(), tx.Signature, &mldsa.Options{Context: SigContext}); err != nil {
		return wrap(ErrSignature, "ML-DSA-65 signature verification failed")
	}
	return nil
}
