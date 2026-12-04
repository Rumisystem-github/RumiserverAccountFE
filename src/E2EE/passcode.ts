import { argon2id } from "hash-wasm";
import { decrypt, encrypt, import_key } from "../Tool/encrypt";

//デバイス保存用のパスコードラップ(任意機能)
//パスコードからArgon2idでKEK(鍵暗号化鍵)を導出し、マスター鍵を
//AES-256-GCMで暗号化してこのデバイスにだけ保存する。サーバーには送らない。
//パスコードはエントロピーが低いので、安全性はパスフレーズより落ちる。

//パスコード用のArgon2idパラメータ(マスター鍵導出とは別に持つ。レコード側にも保存する)
type Argon2Param = {
	memorySize: number,
	iterations: number,
	parallelism: number
};
const PASSCODE_ARGON2_PARAMS: Argon2Param = {
	memorySize: 262144, //KiB単位(256MiB)
	iterations: 3,
	parallelism: 4
};
const HASH_LENGTH = 32;
const SALT_BYTES = 16;
const MIN_PASSCODE_LENGTH = 4;
const STORAGE_KEY = "VAULT_WRAPPED_MASTERKEY";

//保存レコード。JSON化してlocalStorageに置く
export type WrappedMasterKey = {
	version: 1,
	salt: string, //base64
	cipher: string, //base64
	iv: string, //base64
	tag: string, //base64
	argon2: Argon2Param
};

//パスコードの正規化。大文字小文字は区別し、前後の空白だけ落とす
function normalize_passcode(passcode: string): string {
	return passcode.normalize("NFC").trim();
}

async function derive_kek(passcode: string, salt: Uint8Array, param: Argon2Param): Promise<CryptoKey> {
	const raw = await argon2id({
		password: normalize_passcode(passcode),
		salt: salt,
		parallelism: param.parallelism,
		iterations: param.iterations,
		memorySize: param.memorySize,
		hashLength: HASH_LENGTH,
		outputType: "binary"
	});
	return await import_key(raw);
}

/**
 * マスター鍵をパスコードでラップして、このデバイスに保存する
 * @param master_key マスター鍵
 * @param passcode パスコード(4文字以上)
 */
export async function save_masterkey_with_passcode(master_key: Uint8Array, passcode: string) {
	if (normalize_passcode(passcode).length < MIN_PASSCODE_LENGTH) {
		throw new Error("パスコードは4文字以上にしてください");
	}

	const salt = new Uint8Array(SALT_BYTES);
	crypto.getRandomValues(salt);

	const kek = await derive_kek(passcode, salt, PASSCODE_ARGON2_PARAMS);
	const enc = await encrypt(kek, master_key);

	const record: WrappedMasterKey = {
		version: 1,
		salt: salt.toBase64(),
		cipher: enc.cipher.toBase64(),
		iv: enc.iv.toBase64(),
		tag: enc.tag.toBase64(),
		argon2: PASSCODE_ARGON2_PARAMS
	};
	localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
}

/**
 * 保存済みのラップレコードを読む。無ければnull
 */
export function load_wrapped_masterkey(): WrappedMasterKey | null {
	const text = localStorage.getItem(STORAGE_KEY);
	if (text == null) return null;
	return JSON.parse(text) as WrappedMasterKey;
}

/**
 * ラップレコードからマスター鍵を取り出す
 * @param record load_wrapped_masterkeyの戻り値
 * @param passcode パスコード
 * @returns マスター鍵。パスコードが違う・改変されている場合はnull
 */
export async function unwrap_masterkey_with_passcode(record: WrappedMasterKey, passcode: string): Promise<Uint8Array | null> {
	try {
		const kek = await derive_kek(passcode, Uint8Array.fromBase64(record.salt), record.argon2);
		return await decrypt(kek, {
			cipher: Uint8Array.fromBase64(record.cipher),
			iv: Uint8Array.fromBase64(record.iv),
			tag: Uint8Array.fromBase64(record.tag)
		});
	} catch {
		return null;
	}
}
