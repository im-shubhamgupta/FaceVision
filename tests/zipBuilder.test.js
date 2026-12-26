import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createZip } from '../assets/js/utils/zipBuilder.js';


// Read entries back from the central directory.
function readZip(bytes) {

    const view = new DataView(bytes.buffer);
    const end = bytes.length - 22;

    assert.equal(view.getUint32(end, true), 0x06054b50, 'end of central directory signature');

    const count = view.getUint16(end + 10, true);
    let pointer = view.getUint32(end + 16, true);
    const entries = [];

    for (let index = 0; index < count; index++) {

        assert.equal(view.getUint32(pointer, true), 0x02014b50, 'central directory signature');

        const nameLength = view.getUint16(pointer + 28, true);
        const size = view.getUint32(pointer + 20, true);
        const offset = view.getUint32(pointer + 42, true);
        const localNameLength = view.getUint16(offset + 26, true);

        assert.equal(view.getUint32(offset, true), 0x04034b50, 'local header signature');

        entries.push({
            name: new TextDecoder().decode(bytes.slice(pointer + 46, pointer + 46 + nameLength)),
            crc: view.getUint32(pointer + 16, true),
            utf8Flag: view.getUint16(pointer + 8, true) & 0x0800,
            data: new TextDecoder().decode(bytes.slice(offset + 30 + localNameLength, offset + 30 + localNameLength + size))
        });

        pointer += 46 + nameLength;
    }

    return entries;
}


test('zip contains every file with correct content', async () => {

    const zip = await createZip([
        { name: 'a.txt', blob: new Blob(['hello']) },
        { name: 'b.txt', blob: new Blob(['world!']) }
    ]);

    const entries = readZip(new Uint8Array(await zip.arrayBuffer()));

    assert.equal(zip.type, 'application/zip');
    assert.deepEqual(entries.map((entry) => [entry.name, entry.data]), [['a.txt', 'hello'], ['b.txt', 'world!']]);
});


test('CRC-32 matches the standard check value', async () => {

    // Standard CRC-32 test vector: "123456789" -> 0xCBF43926.
    const zip = await createZip([{ name: 'check.txt', blob: new Blob(['123456789']) }]);

    assert.equal(readZip(new Uint8Array(await zip.arrayBuffer()))[0].crc, 0xCBF43926);
});


test('non-English file names are stored as UTF-8', async () => {

    const zip = await createZip([{ name: 'तस्वीर.jpg', blob: new Blob(['x']) }]);
    const [entry] = readZip(new Uint8Array(await zip.arrayBuffer()));

    assert.equal(entry.name, 'तस्वीर.jpg');
    assert.ok(entry.utf8Flag);
});


test('empty list gives a valid empty zip', async () => {

    const zip = await createZip([]);

    assert.equal(readZip(new Uint8Array(await zip.arrayBuffer())).length, 0);
});
