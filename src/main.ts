import { XMLParser } from "fast-xml-parser";
import type { User } from "./Type/user";
import { tokenkey_is_logined, tokenkey_sign } from "./Tool/Tokenkey";
import { api_get } from "./Tool/api";
import type { GetSessionSelf } from "./Type/api_type";

let user: User;

export async function init() {
	await login();
}

async function login() {
	if ((await tokenkey_is_logined()) == false) {
		//window.location.href = "/login.html";
		return;
	}

	const login_result = await api_get<GetSessionSelf>("/api/session/self");
	user = login_result.USER as User;
}

export function get_user(): User {
	return user;
}