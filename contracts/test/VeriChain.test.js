const { expect } = require("chai");
const { ethers } = require("hardhat");
const {
  loadFixture,
} = require("@nomicfoundation/hardhat-toolbox/network-helpers");

describe("VeriChain Production Contract", function () {
  async function deployFixture() {
    const [admin, facultyIssuer, hacker, verifier] = await ethers.getSigners();
    const VeriChain = await ethers.getContractFactory("VeriChain");
    const verichain = await VeriChain.deploy();

    const ISSUER_ROLE = await verichain.ISSUER_ROLE();
    const docHash1 = ethers.sha256(ethers.toUtf8Bytes("ijazah-iin-2026.pdf"));
    const docHash2 = ethers.sha256(ethers.toUtf8Bytes("ijazah-budi-2026.pdf"));

    return {
      verichain,
      admin,
      facultyIssuer,
      hacker,
      verifier,
      ISSUER_ROLE,
      docHash1,
      docHash2,
    };
  }

  describe("Role-Based Access Control (RBAC)", function () {
    it("Admin dapat memberikan ISSUER_ROLE ke staf/fakultas lain", async function () {
      const { verichain, facultyIssuer, ISSUER_ROLE, docHash1 } =
        await loadFixture(deployFixture);

      await verichain.grantRole(ISSUER_ROLE, facultyIssuer.address);
      expect(
        await verichain.hasRole(ISSUER_ROLE, facultyIssuer.address),
      ).to.equal(true);

      await expect(
        verichain
          .connect(facultyIssuer)
          .issueCertificate(
            "Iin",
            "Telecommunications Engineering",
            docHash1,
            "ipfs://QmExample",
          ),
      ).to.emit(verichain, "CertificateIssued");
    });

    it("Hacker tanpa ISSUER_ROLE ditolak dengan custom error OpenZeppelin", async function () {
      const { verichain, hacker, ISSUER_ROLE, docHash1 } = await loadFixture(
        deployFixture,
      );

      await expect(
        verichain
          .connect(hacker)
          .issueCertificate("Hacker", "Fake Degree", docHash1, ""),
      )
        .to.be.revertedWithCustomError(
          verichain,
          "AccessControlUnauthorizedAccount",
        )
        .withArgs(hacker.address, ISSUER_ROLE);
    });
  });

  describe("Issuance, Batching & Verification", function () {
    it("Berhasil menerbitkan dan memverifikasi lewat certId maupun documentHash", async function () {
      const { verichain, admin, verifier, docHash1 } = await loadFixture(
        deployFixture,
      );

      await verichain.issueCertificate(
        "Iin",
        "Blockchain Engineering",
        docHash1,
        "ipfs://Qm123",
      );

      // Verifikasi langsung pakai SHA-256 hash dokumen (alur FastAPI PDF upload)
      const res = await verichain
        .connect(verifier)
        .verifyByDocumentHash(docHash1);
      expect(res.exists).to.equal(true);
      expect(res.recipientName).to.equal("Iin");
      expect(res.issuer).to.equal(admin.address);
      expect(res.isValid).to.equal(true);

      // Verifikasi pakai certId hasil temuan
      const detail = await verichain
        .connect(verifier)
        .verifyCertificate(res.certId);
      expect(detail.metadataURI).to.equal("ipfs://Qm123");
      expect(detail.isValid).to.equal(true);
      expect(await verichain.totalCertificates()).to.equal(1n);
    });

    it("Berhasil melakukan Batch Issuance dalam satu transaksi", async function () {
      const { verichain, docHash1, docHash2 } = await loadFixture(
        deployFixture,
      );

      await verichain.batchIssueCertificates(
        ["Iin", "Budi"],
        ["Telecommunications Engineering", "Computer Science"],
        [docHash1, docHash2],
        ["ipfs://Qm1", "ipfs://Qm2"],
      );

      expect(await verichain.totalCertificates()).to.equal(2n);
      const checkBudi = await verichain.verifyByDocumentHash(docHash2);
      expect(checkBudi.exists).to.equal(true);
      expect(checkBudi.recipientName).to.equal("Budi");
    });

    it("Menolak dokumen duplikat dengan DocumentHashAlreadyRegistered", async function () {
      const { verichain, docHash1 } = await loadFixture(deployFixture);

      await verichain.issueCertificate("Iin", "Course A", docHash1, "");
      await expect(
        verichain.issueCertificate("Orang Lain", "Course B", docHash1, ""),
      )
        .to.be.revertedWithCustomError(
          verichain,
          "DocumentHashAlreadyRegistered",
        )
        .withArgs(docHash1);
    });
  });

  describe("Revocation & Emergency Pause", function () {
    it("Issuer dapat mencabut sertifikat dan status validasi menjadi false", async function () {
      const { verichain, docHash1 } = await loadFixture(deployFixture);

      await verichain.issueCertificate(
        "Iin",
        "Blockchain Engineering",
        docHash1,
        "",
      );
      const { certId } = await verichain.verifyByDocumentHash(docHash1);

      await expect(
        verichain.revokeCertificate(certId, "Kesalahan penulisan nama"),
      ).to.emit(verichain, "CertificateRevoked");

      const afterRevoke = await verichain.verifyByDocumentHash(docHash1);
      expect(afterRevoke.exists).to.equal(true);
      expect(afterRevoke.isValid).to.equal(false);
    });

    it("Admin dapat mem-pause kontrak saat kondisi darurat", async function () {
      const { verichain, docHash1 } = await loadFixture(deployFixture);

      await verichain.pause();
      await expect(
        verichain.issueCertificate(
          "Iin",
          "Blockchain Engineering",
          docHash1,
          "",
        ),
      ).to.be.revertedWithCustomError(verichain, "EnforcedPause");

      await verichain.unpause();
      await expect(
        verichain.issueCertificate(
          "Iin",
          "Blockchain Engineering",
          docHash1,
          "",
        ),
      ).to.emit(verichain, "CertificateIssued");
    });
  });
});
