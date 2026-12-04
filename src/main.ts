import type { User } from "./Type/user";
import { tokenkey_is_logined } from "./Tool/Tokenkey";
import { api_get } from "./Tool/api";
import type { GetSessionSelf } from "./Type/api_type";
import { dialog_disable_default_css } from "webdialog";

let user: User;

export async function init() {
	dialog_disable_default_css();

	await login();
}

async function login() {
	if ((await tokenkey_is_logined()) == false) {
		window.location.href = "/login.html";
		return;
	}

	const login_result = await api_get<GetSessionSelf>("/api/session/self");
	if (login_result.STATUS == false) {
		window.location.href = "/login.html";
		return;
	}
	user = login_result.USER as User;

	//初期設定が終わっていなければwelcomeへ(welcome自身は除く)
	if (user.IS_WELCOME_DONE == false && window.location.pathname != "/welcome.html") {
		window.location.href = "/welcome.html";
		return;
	}
}

export function get_user(): User {
	return user;
}