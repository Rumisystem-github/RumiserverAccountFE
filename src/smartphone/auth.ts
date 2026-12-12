import { init } from "./main";
import { show_dialog } from "webdialog";
import { is_valid_id, normalize_app_name, parse_permission, permission_mode_text, send_approval } from "../Tool/ruauth";

let mel = {
	error: document.getElementById("AUTH_ERROR")! as HTMLDivElement,
	confirm: document.getElementById("AUTH_CONFIRM")! as HTMLDivElement,
	permission_list: document.getElementById("AUTH_PERMISSION_LIST")! as HTMLUListElement,
	app_name: document.getElementById("AUTH_APP_NAME")! as HTMLSpanElement,
	app_name_note: document.getElementById("AUTH_APP_NAME_NOTE")! as HTMLDivElement,
	approve_button: document.getElementById("AUTH_APPROVE")! as HTMLButtonElement,
	deny_button: document.getElementById("AUTH_DENY")! as HTMLButtonElement,
	done: document.getElementById("AUTH_DONE")! as HTMLDivElement,
	denied: document.getElementById("AUTH_DENIED")! as HTMLDivElement
};

let processing: boolean = false;

window.addEventListener("load", async function() {
	await init();

	const query = new URLSearchParams(window.location.search);
	const id = query.get("id");
	const permission_query = query.get("permission");
	const permission_list = parse_permission(permission_query);
	const app_name = normalize_app_name(query.get("name"));

	if (is_valid_id(id) == false || permission_query == null || permission_list == null) {
		mel.error.style.display = "";
		return;
	}

	if (app_name != null) {
		//自己申告の名前なので、テキストとしてそのまま入れる
		mel.app_name.textContent = "「" + app_name + "」";
		mel.app_name_note.style.display = "";
	}

	for (const permission of permission_list) {
		const item = document.createElement("li");
		item.innerText = permission.label + " (" + permission.name + "): " + permission_mode_text(permission);
		mel.permission_list.appendChild(item);
	}
	mel.confirm.style.display = "";

	mel.approve_button.onclick = async function() {
		await send(id, permission_query, true, app_name);
	};
	mel.deny_button.onclick = async function() {
		await send(id, permission_query, false, app_name);
	};
});

async function send(id: string, permission_query: string, approve: boolean, app_name: string | null) {
	if (processing) return;
	processing = true;
	mel.approve_button.disabled = true;
	mel.deny_button.disabled = true;

	try {
		const ok = await send_approval(id, permission_query, approve, app_name);
		if (ok == false) {
			show_dialog("送信に失敗しました。もう一度お試しください");
			processing = false;
			mel.approve_button.disabled = false;
			mel.deny_button.disabled = false;
			return;
		}
	} catch (e) {
		show_dialog("送信に失敗しました。もう一度お試しください");
		processing = false;
		mel.approve_button.disabled = false;
		mel.deny_button.disabled = false;
		return;
	}

	mel.confirm.style.display = "none";
	if (approve) {
		mel.done.style.display = "";
	} else {
		mel.denied.style.display = "";
	}
}
