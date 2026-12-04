package pqtx

import (
	"errors"
	"math/big"
)

// Strict RLP (Ethereum Yellow Paper, Appendix B). The decoder rejects every
// non-canonical form so that each transaction has exactly one encoding.
// Mirrors reference/pq-tx/src/rlp.mjs.

var errRLP = errors.New("rlp")

// item is either a byte string (list == nil, isList == false) or a list.
type item struct {
	isList bool
	str    []byte
	list   []item
}

func rlpString(b []byte) item { return item{str: b} }
func rlpList(xs ...item) item  { return item{isList: true, list: xs} }

func rlpUint(v *big.Int) item { return rlpString(v.Bytes()) } // big.Int.Bytes is minimal; zero -> empty

func encode(it item) []byte {
	if !it.isList {
		if len(it.str) == 1 && it.str[0] < 0x80 {
			return []byte{it.str[0]}
		}
		return append(header(len(it.str), 0x80), it.str...)
	}
	var body []byte
	for _, x := range it.list {
		body = append(body, encode(x)...)
	}
	return append(header(len(body), 0xc0), body...)
}

func header(n int, offset byte) []byte {
	if n < 56 {
		return []byte{offset + byte(n)}
	}
	lb := new(big.Int).SetInt64(int64(n)).Bytes()
	return append([]byte{offset + 55 + byte(len(lb))}, lb...)
}

const maxLengthOfLength = 4

func decode(b []byte) (item, error) {
	it, end, err := decodeAt(b, 0, len(b))
	if err != nil {
		return item{}, err
	}
	if end != len(b) {
		return item{}, errors.Join(errRLP, errors.New("trailing bytes"))
	}
	return it, nil
}

// decodeAt reads one item starting at pos; limit bounds the enclosing list.
func decodeAt(b []byte, pos, limit int) (item, int, error) {
	fail := func(msg string) (item, int, error) { return item{}, 0, errors.Join(errRLP, errors.New(msg)) }
	if pos >= limit {
		return fail("unexpected end of input")
	}
	p := b[pos]
	switch {
	case p < 0x80:
		return rlpString([]byte{p}), pos + 1, nil
	case p <= 0xb7:
		n, start := int(p-0x80), pos+1
		if start+n > limit {
			return fail("string overruns input")
		}
		if n == 1 && b[start] < 0x80 {
			return fail("non-canonical single byte")
		}
		return rlpString(clone(b[start : start+n])), start + n, nil
	case p <= 0xbf:
		n, start, err := longLength(b, pos+1, int(p-0xb7), limit)
		if err != nil {
			return item{}, 0, err
		}
		if start+n > limit {
			return fail("string overruns input")
		}
		return rlpString(clone(b[start : start+n])), start + n, nil
	case p <= 0xf7:
		n, start := int(p-0xc0), pos+1
		if start+n > limit {
			return fail("list overruns input")
		}
		return decodeList(b, start, start+n)
	default:
		n, start, err := longLength(b, pos+1, int(p-0xf7), limit)
		if err != nil {
			return item{}, 0, err
		}
		if start+n > limit {
			return fail("list overruns input")
		}
		return decodeList(b, start, start+n)
	}
}

func longLength(b []byte, pos, lenOfLen, limit int) (int, int, error) {
	fail := func(msg string) (int, int, error) { return 0, 0, errors.Join(errRLP, errors.New(msg)) }
	if lenOfLen > maxLengthOfLength {
		return fail("length field too large")
	}
	if pos+lenOfLen > limit {
		return fail("length overruns input")
	}
	if b[pos] == 0 {
		return fail("non-canonical length with leading zero")
	}
	n := 0
	for _, c := range b[pos : pos+lenOfLen] {
		n = n<<8 | int(c)
	}
	if n < 56 {
		return fail("non-canonical long form for short payload")
	}
	return n, pos + lenOfLen, nil
}

func decodeList(b []byte, start, end int) (item, int, error) {
	out := item{isList: true, list: []item{}}
	for pos := start; pos < end; {
		it, next, err := decodeAt(b, pos, end)
		if err != nil {
			return item{}, 0, err
		}
		out.list = append(out.list, it)
		pos = next
	}
	return out, end, nil
}

func clone(b []byte) []byte { return append([]byte(nil), b...) }
