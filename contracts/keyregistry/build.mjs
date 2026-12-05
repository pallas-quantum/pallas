// Compile KeyRegistry for the London EVM (Pallas genesis has no Shanghai, so no PUSH0)
// and write the runtime bytecode that goes into the genesis alloc at 0x...AE01.
import solc from 'solc';
import { readFileSync, writeFileSync } from 'node:fs';

const input = {
  language: 'Solidity',
  sources: { 'KeyRegistry.sol': { content: readFileSync('KeyRegistry.sol', 'utf8') } },
  settings: {
    evmVersion: 'london',
    optimizer: { enabled: true, runs: 200 },
    metadata: { bytecodeHash: 'none' },
    outputSelection: { '*': { '*': ['abi', 'evm.deployedBytecode.object'] } },
  },
};
const out = JSON.parse(solc.compile(JSON.stringify(input)));
const errors = (out.errors ?? []).filter((e) => e.severity === 'error');
if (errors.length) {
  console.error(errors.map((e) => e.formattedMessage).join('\n'));
  process.exit(1);
}
const c = out.contracts['KeyRegistry.sol'].KeyRegistry;
const runtime = '0x' + c.evm.deployedBytecode.object;
writeFileSync('KeyRegistry.json', JSON.stringify({ compiler: solc.version(), evmVersion: 'london', abi: c.abi, runtime }, null, 1) + '\n');
console.log(`solc ${solc.version()}  runtime ${(runtime.length - 2) / 2} bytes`);
