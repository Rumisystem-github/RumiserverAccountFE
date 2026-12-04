import type { User } from "../Type/user";
import { tokenkey_is_logined } from "../Tool/Tokenkey";
import { api_get } from "../Tool/api";
import type { GetSessionSelf } from "../Type/api_type";
import { is_smartphone, page_name } from "../Tool/device";
import { dialog_disable_default_css } from "webdialog";

let user: User;

export async function init() {
	dialog_disable_default_css();

	//PCならPC用ページへ
	if (is_smartphone() == false) {
		window.location.href = "/" + page_name() + ".html" + window.location.search;
		return;
	}

	await login();
}

async function login() {
	if ((await tokenkey_is_logined()) == false) {
		window.location.href = "/smartphone/login.html";
		return;
	}

	const login_result = await api_get<GetSessionSelf>("/api/session/self");
	if (login_result.STATUS == false) {
		window.location.href = "/smartphone/login.html";
		return;
	}
	user = login_result.USER as User;

	//初期設定が終わっていなければwelcomeへ(welcome自身は除く)
	//iframe内(welcomeに埋め込まれたアイコン/ヘッダー編集)では飛ばさない。
	//飛ばすとwelcomeの中でwelcomeが開かれて無限にネストする
	if (user.IS_WELCOME_DONE == false && window.location.pathname != "/smartphone/welcome.html" && window.self == window.top) {
		window.location.href = "/smartphone/welcome.html";
		return;
	}
}

export function get_user(): User {
	return user;
}
