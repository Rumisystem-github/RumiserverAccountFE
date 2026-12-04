import type { User } from "./Type/user";
import { tokenkey_is_logined } from "./Tool/Tokenkey";
import { api_get } from "./Tool/api";
import type { GetSessionSelf } from "./Type/api_type";
import { is_smartphone, page_name } from "./Tool/device";
import { dialog_disable_default_css } from "webdialog";

//スマホ用ページがあるページ
const smartphone_page_list = ["dashboard", "welcome", "prof_edit", "secure", "e2ee", "icon_form", "header_form", "auth"];

let user: User;

export async function init() {
	dialog_disable_default_css();

	//スマホならスマホ用ページへ
	if (is_smartphone()) {
		const name = page_name();
		if (smartphone_page_list.includes(name)) {
			window.location.href = "/smartphone/" + name + ".html" + window.location.search;
			return;
		}
	}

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
	//iframe内(welcomeに埋め込まれたアイコン/ヘッダー編集)では飛ばさない。
	//飛ばすとwelcomeの中でwelcomeが開かれて無限にネストする
	if (user.IS_WELCOME_DONE == false && window.location.pathname != "/welcome.html" && window.self == window.top) {
		window.location.href = "/welcome.html";
		return;
	}
}

export function get_user(): User {
	return user;
}