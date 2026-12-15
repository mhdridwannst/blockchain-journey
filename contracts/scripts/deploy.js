const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying VeriChain dengan akun:", deployer.address);

  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log("Saldo akun:", hre.ethers.formatEther(balance), "ETH");

  const VeriChain = await hre.ethers.getContractFactory("VeriChain");
  const verichain = await VeriChain.deploy();

  await verichain.waitForDeployment();
  const contractAddress = await verichain.getAddress();

  console.log("\n✅ VeriChain berhasil di-deploy!");
  console.log("Contract Address:", contractAddress);
  console.log("Network         :", hre.network.name);

  if (hre.network.name === "sepolia") {
    console.log(
      `Etherscan URL   : https://sepolia.etherscan.io/address/${contractAddress}`,
    );
    console.log("\nMenunggu 5 blok konfirmasi sebelum verifikasi Etherscan...");
    await verichain.deploymentTransaction().wait(5);

    console.log("Memverifikasi source code di Etherscan...");
    try {
      await hre.run("verify:verify", {
        address: contractAddress,
        constructorArguments: [],
      });
      console.log("✅ Source code berhasil diverifikasi di Etherscan!");
    } catch (err) {
      console.log("⚠️ Catatan verifikasi:", err.message);
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
