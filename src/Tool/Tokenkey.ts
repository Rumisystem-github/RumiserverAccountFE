const DB_NAME = "RSV-TOKENKEY";
const STORE = "TOKENKEY"
const ID = "TOKENKEY";
const KEY_TYPE= "Ed25519";

function open_db(): Promise<IDBDatabase> {
	return new Promise((resolve, reject) => {
		const opr = indexedDB.open(DB_NAME, 1);
		opr.onupgradeneeded = () => opr.result.createObjectStore(STORE);
		opr.onsuccess = () => resolve(opr.result);
		opr.onerror = () => reject(opr.error);
	});
}

async function insert_db(id: string, value: any): Promise<void> {
	const db = await open_db();

	return new Promise((resolve, reject) => {
		const t = db.transaction(STORE, "readwrite");
		t.objectStore(STORE).put(value, id);
		t.oncomplete = () => resolve();
		t.onerror = () => reject(t.error);
	});
}

async function get_db<T>(id: string): Promise<T | null> {
	const db = await open_db();
	return new Promise((resolve, reject) => {
		const t = db.transaction(STORE).objectStore(STORE).get(id);
		t.onsuccess = () => resolve(t.result as T);
		t.onerror = () => reject(t.error);
	});
}

function to_base64(bytes: Uint8Array): string {
	let bin = "";
	for (let i = 0; i < bytes.length; i++) {
		bin += String.fromCharCode(bytes[i]);
	}
	return btoa(bin);
}

function to_hex(bytes: Uint8Array): string {
	let hex: string = "";
	for (let i = 0; i < bytes.length; i++) {
		hex += bytes[i].toString(16).padStart(2, "0");
	}
	return hex;
}

async function sha_256(data: Uint8Array): Promise<string> {
	return to_hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new Uint8Array(data))));
}

function random_number(): number {
	const arr = new Uint32Array(1);
	crypto.getRandomValues(arr);
	return arr[0];
}

export async function tokenkey_is_logined(): Promise<boolean> {
	let keypair = await get_db<CryptoKeyPair>(ID);
	if (keypair == null) {
		return false;
	} else {
		return true;
	}
}

/**
 * トークンキーを作成＆登録します
 */
export async function tokenkey_regist(): Promise<string> {
	let keypair = await get_db<CryptoKeyPair>(ID);

	//なければ登録
	if (keypair == null) {
		keypair = await crypto.subtle.generateKey(
			{ name: KEY_TYPE },
			true,
			[ "sign", "verify"]
		);

		await insert_db(ID, keypair);
	}

	const publickey = new Uint8Array(await crypto.subtle.exportKey("raw", keypair.publicKey));

	return to_base64(publickey);
}

export type SignData = {
	sign: string
	timestamp: number,
	nonce: number,
	fingerprint: string
};

/**
 * トークンキーで署名を作成します
 */
export async function tokenkey_sign(method: string, path: string, body: Uint8Array): Promise<SignData> {
	const keypair = await get_db<CryptoKeyPair>(ID);
	if (keypair == null) throw new Error("トークンキーがねえぞ！");

	const timestamp = Math.floor(Date.now() / 1000);
	const fingerprint = await sha_256(new Uint8Array(await crypto.subtle.exportKey("raw", keypair.publicKey)));
	const nonce = random_number();
	const body_sha256 = await sha_256(body);
	const sign_text = `${method}\n${timestamp}\n${nonce}\n${fingerprint}\n${path}\n${body_sha256}`;

	const data = new TextEncoder().encode(sign_text);
	const sign = await crypto.subtle.sign(
		{ name: KEY_TYPE },
		keypair.privateKey,
		data
	);

	return {
		sign: to_base64(new Uint8Array(sign)),
		timestamp: timestamp,
		nonce: nonce,
		fingerprint: fingerprint
	}
}