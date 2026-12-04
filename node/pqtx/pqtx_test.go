package pqtx

import (
	"crypto/mldsa"
	"encoding/hex"
	"encoding/json"
	"errors"
	"math/big"
	"os"
	"path/filepath"
	"testing"
)

const vectorDir = "../../reference/pq-tx/vectors"

func mustHex(t *testing.T, s string) []byte {
	t.Helper()
	b, err := hex.DecodeString(s)
	if err != nil {
		t.Fatalf("bad hex: %v", err)
	}
	return b
}

func load(t *testing.T, name string, v any) {
	t.Helper()
	raw, err := os.ReadFile(filepath.Join(vectorDir, name))
	if err != nil {
		t.Fatal(err)
	}
	if err := json.Unmarshal(raw, v); err != nil {
		t.Fatal(err)
	}
}

type pqtxVectors struct {
	MasterSeed string `json:"masterSeed"`
	Keys       []struct {
		Index     uint32 `json:"index"`
		KeySeed   string `json:"keySeed"`
		PublicKey string `json:"publicKey"`
		Address   string `json:"address"`
	} `json:"keys"`
	Cases []struct {
		Name                  string  `json:"name"`
		ChainID               string  `json:"chainId"`
		RegisteredAuthKeyHash *string `json:"registeredAuthKeyHash"`
		Encoded               string  `json:"encoded"`
		TxHash                string  `json:"txHash"`
		From                  string  `json:"from"`
	} `json:"cases"`
}

// Cross-implementation check: Go stdlib crypto/mldsa vs the JS reference.
func TestReferenceKeysMatch(t *testing.T) {
	var v pqtxVectors
	load(t, "pqtx-v1.json", &v)
	master := mustHex(t, v.MasterSeed)
	for _, k := range v.Keys {
		seed, err := DeriveKeySeed(master, k.Index)
		if err != nil {
			t.Fatal(err)
		}
		if hex.EncodeToString(seed) != k.KeySeed {
			t.Fatalf("key %d: seed mismatch", k.Index)
		}
		key, err := KeyFromSeed(seed)
		if err != nil {
			t.Fatal(err)
		}
		if hex.EncodeToString(key.PublicKey().Bytes()) != k.PublicKey {
			t.Fatalf("key %d: public key mismatch", k.Index)
		}
		addr, _ := AddressOf(key.PublicKey().Bytes())
		if hex.EncodeToString(addr[:]) != k.Address {
			t.Fatalf("key %d: address mismatch", k.Index)
		}
	}
}

func TestReferenceTransactionsDecodeVerifyAndReproduce(t *testing.T) {
	var v pqtxVectors
	load(t, "pqtx-v1.json", &v)
	master := mustHex(t, v.MasterSeed)
	keys := map[string]*mldsa.PrivateKey{}
	for _, k := range v.Keys {
		seed, _ := DeriveKeySeed(master, k.Index)
		key, _ := KeyFromSeed(seed)
		keys[k.PublicKey] = key
	}
	for _, c := range v.Cases {
		t.Run(c.Name, func(t *testing.T) {
			encoded := mustHex(t, c.Encoded)
			tx, err := Decode(encoded)
			if err != nil {
				t.Fatalf("decode: %v", err)
			}
			if hex.EncodeToString(tx.Hash()) != c.TxHash {
				t.Fatal("tx hash mismatch")
			}
			chainID, _ := new(big.Int).SetString(c.ChainID, 10)
			var registered []byte
			if c.RegisteredAuthKeyHash != nil {
				registered = mustHex(t, *c.RegisteredAuthKeyHash)
			}
			if err := tx.Verify(chainID, registered); err != nil {
				t.Fatalf("verify: %v", err)
			}
			// Re-sign deterministically in Go: must equal the JS output byte for byte.
			key := keys[hex.EncodeToString(tx.PublicKey)]
			resigned := *tx
			resigned.Signature = nil
			if err := resigned.Sign(key, true); err != nil {
				t.Fatal(err)
			}
			if hex.EncodeToString(resigned.Encode()) != c.Encoded {
				t.Fatal("Go deterministic signature differs from the reference vector")
			}
		})
	}
}

func TestACVPKeyGen(t *testing.T) {
	var v struct {
		Tests []struct {
			TcID int    `json:"tcId"`
			Seed string `json:"seed"`
			Pk   string `json:"pk"`
		} `json:"tests"`
	}
	load(t, "acvp-mldsa65-keygen.json", &v)
	for _, tc := range v.Tests {
		key, err := mldsa.NewPrivateKey(mldsa.MLDSA65(), mustHex(t, tc.Seed))
		if err != nil {
			t.Fatal(err)
		}
		if hex.EncodeToString(key.PublicKey().Bytes()) != lower(tc.Pk) {
			t.Fatalf("tcId %d: public key mismatch", tc.TcID)
		}
	}
	t.Logf("%d keyGen vectors", len(v.Tests))
}

func TestACVPSigVer(t *testing.T) {
	var v struct {
		Tests []struct {
			TcID       int    `json:"tcId"`
			TestPassed bool   `json:"testPassed"`
			Pk         string `json:"pk"`
			Message    string `json:"message"`
			Context    string `json:"context"`
			Signature  string `json:"signature"`
		} `json:"tests"`
	}
	load(t, "acvp-mldsa65-sigver.json", &v)
	for _, tc := range v.Tests {
		pk, err := mldsa.NewPublicKey(mldsa.MLDSA65(), mustHex(t, tc.Pk))
		ok := err == nil && mldsa.Verify(pk, mustHex(t, tc.Message), mustHex(t, tc.Signature), &mldsa.Options{Context: string(mustHex(t, tc.Context))}) == nil
		if ok != tc.TestPassed {
			t.Fatalf("tcId %d: got %v want %v", tc.TcID, ok, tc.TestPassed)
		}
	}
	t.Logf("%d sigVer vectors", len(v.Tests))
}

func newSigned(t *testing.T, chainID int64) (*Tx, *mldsa.PrivateKey) {
	t.Helper()
	seed, _ := DeriveKeySeed(make([]byte, 32), 0)
	key, _ := KeyFromSeed(seed)
	to := [AddressSize]byte{19: 1}
	tx := &Tx{
		ChainID: big.NewInt(chainID), Nonce: 3, MaxPriorityFeePerGas: big.NewInt(1e9), MaxFeePerGas: big.NewInt(3e10),
		GasLimit: 60000, To: &to, Value: big.NewInt(5), Data: []byte{},
	}
	if err := tx.Sign(key, false); err != nil {
		t.Fatal(err)
	}
	return tx, key
}

func TestRejections(t *testing.T) {
	tx, _ := newSigned(t, 382910)
	enc := tx.Encode()
	if _, err := Decode(enc); err != nil {
		t.Fatalf("round trip: %v", err)
	}
	check := func(name string, err, want error) {
		t.Helper()
		if !errors.Is(err, want) {
			t.Errorf("%s: got %v, want %v", name, err, want)
		}
	}
	check("replay on mainnet", tx.Verify(big.NewInt(38291), nil), ErrChainID)

	flipped := *tx
	flipped.Signature = clone(tx.Signature)
	flipped.Signature[100] ^= 1
	check("flipped signature bit", flipped.Verify(big.NewInt(382910), nil), ErrSignature)

	changed := *tx
	changed.Value = big.NewInt(6)
	check("value changed after signing", changed.Verify(big.NewInt(382910), nil), ErrSignature)

	check("frozen account", tx.Verify(big.NewInt(382910), bytesOf(0xff, 32)), ErrSenderBinding)

	badType := clone(enc)
	badType[0] = 0x02
	_, err := Decode(badType)
	check("legacy/1559 type byte", err, ErrTxType)

	_, err = Decode(append(clone(enc), 0))
	check("trailing byte", err, ErrDecode)

	noCtxKeySeed, _ := DeriveKeySeed(make([]byte, 32), 0)
	key, _ := KeyFromSeed(noCtxKeySeed)
	noCtx := *tx
	noCtx.Signature, _ = key.Sign(nil, tx.SigningMessage(), &mldsa.Options{})
	check("missing domain context", noCtx.Verify(big.NewInt(382910), nil), ErrSignature)
}

func bytesOf(b byte, n int) []byte {
	out := make([]byte, n)
	for i := range out {
		out[i] = b
	}
	return out
}

func lower(s string) string {
	b := []byte(s)
	for i, c := range b {
		if c >= 'A' && c <= 'F' {
			b[i] = c + 32
		}
	}
	return string(b)
}
