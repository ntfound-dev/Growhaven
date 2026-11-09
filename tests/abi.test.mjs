import test from 'node:test';
import assert from 'node:assert/strict';
import { selector, encode, decodeWords } from '../src/abi.js';

test('EVM selectors use keccak256, not SHA3-256', () => {
 assert.equal(selector('transfer(address,uint256)'), 'a9059cbb');
 assert.equal(selector('balanceOf(address,uint256)'), '00fdd58e');
 assert.equal(selector('supportsInterface(bytes4)'), '01ffc9a7');
});
test('ABI encodes fixed-size address and uint args for wallet RPC', () => {
 const data=encode('balanceOf(address,uint256)', ['0x0000000000000000000000000000000000000001', 11]);
 assert.equal(data, '0x00fdd58e'+'0'.repeat(63)+'1'+'0'.repeat(63)+'b');
 assert.deepEqual(decodeWords('0x'+'0'.repeat(63)+'a'), [10n]);
});
