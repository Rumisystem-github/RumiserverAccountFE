export type encrypted = {
	cipher: Uint8Array,
	iv: Uint8Array,
	tag: Uint8Array
};

//IVの長さ(AES-GCMの標準は12バイト)
const IV_LENGTH = 12;
//認証タグの長さ(AES-GCMの既定は128bit)
const TAG_LENGTH = 16;

//WebCryptoはArrayBuffer裏付けのUint8Arrayしか受け付けない(TS 5.7以降の型)。
//ライブラリ由来のUint8ArrayはArrayBufferLike型で弾かれるため、渡す前にコピーして裏付けを確定させる
function to_array_buffer_bytes(data: Uint8Array): Uint8Array<ArrayBuffer> {
	return new Uint8Array(data);
}

/**
 * マスターキーのバイト列からAES-GCM用の鍵を作る
 * @param master_key 鍵のバイト列(32バイトでAES-256)
 * @returns encrypt/decryptに渡す鍵
 */
export async function import_key(master_key: Uint8Array): Promise<CryptoKey> {
	return await crypto.subtle.importKey("raw", to_array_buffer_bytes(master_key), { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

/**
 * AES-GCMで暗号化する
 * @param key importKeyで作ったAES鍵
 * @param plaintext 平文
 * @returns 暗号文・IV・認証タグ
 */
export async function encrypt(key: CryptoKey, plaintext: Uint8Array): Promise<encrypted> {
	const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
	const result = new Uint8Array(await crypto.subtle.encrypt(
		{ name: "AES-GCM", iv: iv },
		key,
		to_array_buffer_bytes(plaintext)
	));

	//WebCryptoはタグを暗号文の末尾に付けて返すので、切り分ける
	return {
		cipher: result.subarray(0, result.length - TAG_LENGTH),
		iv: iv,
		tag: result.subarray(result.length - TAG_LENGTH)
	};
}

/**
 * AES-GCMで復号する
 * @param key encryptと同じ鍵
 * @param data encryptの戻り値
 * @returns 平文。鍵が違う・改竄されている場合は例外(OperationError)が出る
 */
export async function decrypt(key: CryptoKey, data: encrypted): Promise<Uint8Array> {
	//WebCryptoはタグが末尾に付いた形でしか受け付けないので、戻してから渡す
	const joined = new Uint8Array(data.cipher.length + data.tag.length);
	joined.set(data.cipher, 0);
	joined.set(data.tag, data.cipher.length);

	const plaintext = await crypto.subtle.decrypt(
		{ name: "AES-GCM", iv: to_array_buffer_bytes(data.iv) },
		key,
		joined
	);
	return new Uint8Array(plaintext);
}
