import { XMLBuilder, XMLParser } from "fast-xml-parser";
import { tokenkey_sign } from "./Tokenkey";

const BASE_URL = (function() {
	if (import.meta.env.DEV) {
		return "https://account.beta.rumiserver.jp";
	} else {
		return "https://account.rumiserver.jp";
	}
})();

export async function api_get<T>(path: string): Promise<T> {
	const sign_data = await tokenkey_sign("GET", path, new Uint8Array(0));
	let ajax = await fetch(BASE_URL + path, {
		method: "GET",
		headers: {
			"Signature": sign_data.sign,
			"Signature-Timestamp": sign_data.timestamp.toString(),
			"Signature-Nonce": sign_data.nonce.toString(),
			"Signature-Key-ID": sign_data.fingerprint,
			"Accept": "application/xml"
		}
	});
	const xml_parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });
	const result = xml_parser.parse(await ajax.text())["RESULT"];

	return result as T;
}

export async function api_post<T>(path: string, body: Uint8Array): Promise<T> {
	const sign_data = await tokenkey_sign("POST", path, body);
	let ajax = await fetch(BASE_URL + path, {
		method: "POST",
		headers: {
			"Signature": sign_data.sign,
			"Signature-Timestamp": sign_data.timestamp.toString(),
			"Signature-Nonce": sign_data.nonce.toString(),
			"Signature-Key-ID": sign_data.fingerprint,
			"Accept": "application/xml"
		},
		body: new Uint8Array(body)
	});
	const xml_parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });
	const result = xml_parser.parse(await ajax.text())["RESULT"];

	return result as T;
}

export async function api_patch<T>(path: string, body: Uint8Array): Promise<T> {
	const sign_data = await tokenkey_sign("PATCH", path, body);
	let ajax = await fetch(BASE_URL + path, {
		method: "PATCH",
		headers: {
			"Signature": sign_data.sign,
			"Signature-Timestamp": sign_data.timestamp.toString(),
			"Signature-Nonce": sign_data.nonce.toString(),
			"Signature-Key-ID": sign_data.fingerprint,
			"Accept": "application/xml"
		},
		body: new Uint8Array(body)
	});
	const xml_parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });
	const result = xml_parser.parse(await ajax.text())["RESULT"];

	return result as T;
}

export async function api_patch_xml<T>(path: string, body: any): Promise<T> {
	const xml_builder = new XMLBuilder({ ignoreAttributes: false, format: true, suppressEmptyNode: true });
	const xml = xml_builder.build(
		{
			REQUEST: body
		}
	);

	const result = await api_patch<T>(
		path,
		new TextEncoder().encode(xml)
	);

	return result;
}

export async function api_post_xml<T>(path: string, body: any): Promise<T> {
	const xml_builder = new XMLBuilder({ ignoreAttributes: false, format: true, suppressEmptyNode: true });
	const xml = xml_builder.build(
		{
			REQUEST: body
		}
	);

	const result = await api_post<T>(
		path,
		new TextEncoder().encode(xml)
	);

	return result;
}