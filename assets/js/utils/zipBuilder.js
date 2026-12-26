'use strict';


/**
 * ============================================================
 * ZIP BUILDER (Phase 3)
 * ============================================================
 *
 * Creates a .zip Blob in the browser without any library.
 * Files are STORED (not compressed): JPEG / PNG / WEBP are
 * already compressed, so compression would save almost nothing.
 *
 * Input:  [{ name: 'photo.jpg', blob: Blob }]
 * Output: Promise<Blob> (application/zip)
 * Limits: classic ZIP (no ZIP64) -> under 4 GB and 65,535 files.
 */


/*
| CRC-32 lookup table (standard ZIP polynomial).
*/
const CRC_TABLE = (() => {

    const table = new Uint32Array(256);

    for (let index = 0; index < 256; index++) {

        let value = index;

        for (let bit = 0; bit < 8; bit++) {

            value = (value & 1)
                ? 0xEDB88320 ^ (value >>> 1)
                : value >>> 1;
        }

        table[index] = value >>> 0;
    }

    return table;
})();


function calculateCrc32(bytes) {

    let crc = 0xFFFFFFFF;

    for (let index = 0; index < bytes.length; index++) {

        crc = CRC_TABLE[(crc ^ bytes[index]) & 0xFF] ^ (crc >>> 8);
    }

    return (crc ^ 0xFFFFFFFF) >>> 0;
}


/*
| ZIP stores date/time in MS-DOS format.
*/
function toDosDateTime(date) {

    return {
        time: (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2),
        date: ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate()
    };
}


export async function createZip(files) {

    const encoder = new TextEncoder();
    const { time, date } = toDosDateTime(new Date());

    const parts = [];
    const centralDirectory = [];

    let offset = 0;


    for (const file of files) {

        const nameBytes = encoder.encode(file.name);
        const data = new Uint8Array(await file.blob.arrayBuffer());
        const crc = calculateCrc32(data);


        /*
        | Local file header (30 bytes + name).
        | Flag 0x0800 = file name is UTF-8.
        */
        const localHeader = new DataView(new ArrayBuffer(30));

        localHeader.setUint32(0, 0x04034b50, true);
        localHeader.setUint16(4, 20, true);
        localHeader.setUint16(6, 0x0800, true);
        localHeader.setUint16(8, 0, true);
        localHeader.setUint16(10, time, true);
        localHeader.setUint16(12, date, true);
        localHeader.setUint32(14, crc, true);
        localHeader.setUint32(18, data.length, true);
        localHeader.setUint32(22, data.length, true);
        localHeader.setUint16(26, nameBytes.length, true);
        localHeader.setUint16(28, 0, true);

        parts.push(localHeader, nameBytes, data);


        /*
        | Central directory entry (46 bytes + name).
        */
        const centralHeader = new DataView(new ArrayBuffer(46));

        centralHeader.setUint32(0, 0x02014b50, true);
        centralHeader.setUint16(4, 20, true);
        centralHeader.setUint16(6, 20, true);
        centralHeader.setUint16(8, 0x0800, true);
        centralHeader.setUint16(10, 0, true);
        centralHeader.setUint16(12, time, true);
        centralHeader.setUint16(14, date, true);
        centralHeader.setUint32(16, crc, true);
        centralHeader.setUint32(20, data.length, true);
        centralHeader.setUint32(24, data.length, true);
        centralHeader.setUint16(28, nameBytes.length, true);
        centralHeader.setUint32(42, offset, true);

        centralDirectory.push(centralHeader, nameBytes);


        offset += 30 + nameBytes.length + data.length;
    }


    const centralSize = centralDirectory.reduce(
        (size, part) => size + part.byteLength,
        0
    );


    /*
    | End of central directory record (22 bytes).
    */
    const end = new DataView(new ArrayBuffer(22));

    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, files.length, true);
    end.setUint16(10, files.length, true);
    end.setUint32(12, centralSize, true);
    end.setUint32(16, offset, true);


    return new Blob(
        [...parts, ...centralDirectory, end],
        { type: 'application/zip' }
    );
}
