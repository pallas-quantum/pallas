// SPDX-License-Identifier: Apache-2.0
pragma solidity 0.8.28;

/// @title Pallas KeyRegistry (ADR-0004, pq-transactions.md §6)
/// @notice Predeployed in genesis at 0x000000000000000000000000000000000000AE01.
/// No owner, no admin, no upgrade path. The node reads `authKey[from]` (slot 0)
/// when it validates every type-0x50 transaction:
///   authKey == 0      -> the signing key must hash to the sender's address
///   authKey == h      -> the signing key's authKeyHash must equal h
///   authKey == FROZEN -> no key matches, the account can never send again
contract KeyRegistry {
    /// slot 0: account => authKeyHash of the key allowed to sign for it.
    mapping(address => bytes32) public authKey;
    /// slot 1: account => number of rotations, part of every rotation proof.
    mapping(address => uint256) public nonces;

    bytes32 public constant FROZEN = bytes32(type(uint256).max);
    address internal constant MLDSA65_VERIFY = 0x000000000000000000000000000000000000ae02;
    uint256 internal constant PUBLIC_KEY_SIZE = 1952;
    uint256 internal constant SIGNATURE_SIZE = 3309;
    uint8 internal constant SCHEME_ML_DSA_65 = 0x01;

    event KeyRotated(address indexed account, bytes32 authKeyHash, uint256 nonce);
    event Frozen(address indexed account);

    error BadPublicKey();
    error BadAuthKeyHash();
    error BadProof();
    error AccountFrozen();

    /// @notice Replace the key that may sign for msg.sender.
    /// @param newAuthKeyHash keccak256("PALLAS-AUTHKEY-v1" || 0x01 || newPublicKey)
    /// @param newPublicKey   the new ML-DSA-65 public key (1,952 bytes)
    /// @param proof          ML-DSA-65 signature by the NEW key, context "PALLAS-ROTATE-v1",
    ///                       over abi.encode(chainId, account, newAuthKeyHash, nonces[account]).
    ///                       Proves the new key is held by someone, so an account cannot be
    ///                       rotated to a key nobody controls by mistake.
    function rotate(bytes32 newAuthKeyHash, bytes calldata newPublicKey, bytes calldata proof) external {
        if (authKey[msg.sender] == FROZEN) revert AccountFrozen();
        if (newPublicKey.length != PUBLIC_KEY_SIZE) revert BadPublicKey();
        if (newAuthKeyHash == bytes32(0) || newAuthKeyHash == FROZEN) revert BadAuthKeyHash();
        if (keccak256(abi.encodePacked("PALLAS-AUTHKEY-v1", SCHEME_ML_DSA_65, newPublicKey)) != newAuthKeyHash) {
            revert BadAuthKeyHash();
        }
        if (proof.length != SIGNATURE_SIZE) revert BadProof();

        uint256 nonce = nonces[msg.sender];
        bytes memory message = abi.encode(block.chainid, msg.sender, newAuthKeyHash, nonce);
        bytes memory input = abi.encodePacked(newPublicKey, proof, uint8(16), "PALLAS-ROTATE-v1", message);
        (bool ok, bytes memory out) = MLDSA65_VERIFY.staticcall(input);
        if (!ok || out.length != 32 || uint256(bytes32(out)) != 1) revert BadProof();

        authKey[msg.sender] = newAuthKeyHash;
        nonces[msg.sender] = nonce + 1;
        emit KeyRotated(msg.sender, newAuthKeyHash, nonce + 1);
    }

    /// @notice Permanently disable msg.sender. Irreversible: no key will ever sign for it again.
    function freeze() external {
        authKey[msg.sender] = FROZEN;
        emit Frozen(msg.sender);
    }
}
