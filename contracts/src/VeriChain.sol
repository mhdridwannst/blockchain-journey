// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

/**
 * @title VeriChain
 * @notice Sistem penerbitan dan verifikasi sertifikat/ijazah anti-palsu berbasis blockchain.
 * @dev Menggunakan OpenZeppelin AccessControl, Pausable, Custom Errors, dan Storage Packing.
 */
contract VeriChain is AccessControl, Pausable {
    bytes32 public constant ISSUER_ROLE = keccak256("ISSUER_ROLE");

    // Storage Packing: issuer (20B) + issuedAt (8B) + isRevoked (1B) = 29 bytes (masuk 1 slot 32-byte!)
    struct Certificate {
        address issuer;
        uint64 issuedAt;
        bool isRevoked;
        bytes32 documentHash;
        string recipientName;
        string courseName;
        string metadataURI; // Opsional: link IPFS / metadata off-chain
    }

    // Mapping utama: certId => detail Certificate
    mapping(bytes32 => Certificate) private certificates;
    // Index balik: SHA-256 documentHash => certId (untuk verifikasi langsung via upload PDF)
    mapping(bytes32 => bytes32) private docHashToCertId;

    uint256 public totalCertificates;

    // --- Custom Errors (jauh lebih hemat gas dibanding require string) ---
    error EmptyField();
    error InvalidDocumentHash();
    error CertificateAlreadyExists(bytes32 certId);
    error DocumentHashAlreadyRegistered(bytes32 documentHash);
    error CertificateNotFound(bytes32 certId);
    error CertificateAlreadyRevoked(bytes32 certId);
    error ArrayLengthMismatch();

    // --- Events ---
    event CertificateIssued(
        bytes32 indexed certId,
        bytes32 indexed documentHash,
        address indexed issuer,
        string recipientName,
        string courseName,
        uint64 issuedAt
    );

    event CertificateRevoked(
        bytes32 indexed certId,
        address indexed revokedBy,
        string reason,
        uint64 revokedAt
    );

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ISSUER_ROLE, msg.sender);
    }

    /**
     * @notice Menerbitkan satu sertifikat baru ke blockchain.
     */
    function issueCertificate(
        string calldata _recipientName,
        string calldata _courseName,
        bytes32 _documentHash,
        string calldata _metadataURI
    ) external onlyRole(ISSUER_ROLE) whenNotPaused returns (bytes32) {
        return _issue(_recipientName, _courseName, _documentHash, _metadataURI);
    }

    /**
     * @notice Menerbitkan banyak sertifikat sekaligus dalam satu transaksi (misal: wisuda 1 angkatan).
     */
    function batchIssueCertificates(
        string[] calldata _recipientNames,
        string[] calldata _courseNames,
        bytes32[] calldata _documentHashes,
        string[] calldata _metadataURIs
    ) external onlyRole(ISSUER_ROLE) whenNotPaused returns (bytes32[] memory certIds) {
        uint256 len = _recipientNames.length;
        if (
            len == 0 ||
            len != _courseNames.length ||
            len != _documentHashes.length ||
            len != _metadataURIs.length
        ) {
            revert ArrayLengthMismatch();
        }

        certIds = new bytes32[](len);
        for (uint256 i = 0; i < len; ) {
            certIds[i] = _issue(
                _recipientNames[i],
                _courseNames[i],
                _documentHashes[i],
                _metadataURIs[i]
            );
            unchecked {
                ++i; // Hemat gas untuk increment loop yang aman dari overflow
            }
        }
    }

    /**
     * @notice Mencabut sertifikat yang sudah diterbitkan beserta alasannya.
     */
    function revokeCertificate(
        bytes32 _certId,
        string calldata _reason
    ) external onlyRole(ISSUER_ROLE) whenNotPaused {
        Certificate storage cert = certificates[_certId];
        if (cert.issuedAt == 0) revert CertificateNotFound(_certId);
        if (cert.isRevoked) revert CertificateAlreadyRevoked(_certId);

        cert.isRevoked = true;
        emit CertificateRevoked(_certId, msg.sender, _reason, uint64(block.timestamp));
    }

    /**
     * @notice Verifikasi detail sertifikat menggunakan certId (Gratis / View).
     */
    function verifyCertificate(bytes32 _certId)
        external
        view
        returns (
            string memory recipientName,
            string memory courseName,
            bytes32 documentHash,
            string memory metadataURI,
            address issuer,
            uint64 issuedAt,
            bool isValid
        )
    {
        Certificate memory cert = certificates[_certId];
        if (cert.issuedAt == 0) revert CertificateNotFound(_certId);

        return (
            cert.recipientName,
            cert.courseName,
            cert.documentHash,
            cert.metadataURI,
            cert.issuer,
            cert.issuedAt,
            !cert.isRevoked
        );
    }

    /**
     * @notice Verifikasi langsung menggunakan hash SHA-256 dari file PDF (dipakai FastAPI & Frontend).
     */
    function verifyByDocumentHash(bytes32 _documentHash)
        external
        view
        returns (
            bool exists,
            bytes32 certId,
            string memory recipientName,
            string memory courseName,
            address issuer,
            uint64 issuedAt,
            bool isValid
        )
    {
        bytes32 foundId = docHashToCertId[_documentHash];
        if (foundId == bytes32(0)) {
            return (false, bytes32(0), "", "", address(0), 0, false);
        }

        Certificate memory cert = certificates[foundId];
        return (
            true,
            foundId,
            cert.recipientName,
            cert.courseName,
            cert.issuer,
            cert.issuedAt,
            !cert.isRevoked
        );
    }

    // --- Emergency Controls (Hanya Super Admin) ---
    function pause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _pause();
    }

    function unpause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _unpause();
    }

    // --- Internal Logic ---
    function _issue(
        string calldata _recipientName,
        string calldata _courseName,
        bytes32 _documentHash,
        string calldata _metadataURI
    ) internal returns (bytes32) {
        if (bytes(_recipientName).length == 0 || bytes(_courseName).length == 0) {
            revert EmptyField();
        }
        if (_documentHash == bytes32(0)) {
            revert InvalidDocumentHash();
        }
        if (docHashToCertId[_documentHash] != bytes32(0)) {
            revert DocumentHashAlreadyRegistered(_documentHash);
        }

        bytes32 certId = keccak256(
            abi.encodePacked(_recipientName, _courseName, _documentHash, msg.sender)
        );
        if (certificates[certId].issuedAt != 0) {
            revert CertificateAlreadyExists(certId);
        }

        uint64 nowTs = uint64(block.timestamp);
        certificates[certId] = Certificate({
            issuer: msg.sender,
            issuedAt: nowTs,
            isRevoked: false,
            documentHash: _documentHash,
            recipientName: _recipientName,
            courseName: _courseName,
            metadataURI: _metadataURI
        });

        docHashToCertId[_documentHash] = certId;
        unchecked {
            ++totalCertificates;
        }

        emit CertificateIssued(
            certId,
            _documentHash,
            msg.sender,
            _recipientName,
            _courseName,
            nowTs
        );

        return certId;
    }
}