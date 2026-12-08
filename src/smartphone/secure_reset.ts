import { show_dialog, dialog_disable_default_css } from "webdialog";
import { api_get, api_post, api_post_xml } from "../Tool/api";
import { tokenkey_regist } from "../Tool/Tokenkey";
import { is_smartphone } from "../Tool/device";
import { copy_text } from "../Tool/clipboard";
import type { GetReset, PostReset, PostResetConsume, StandardAPIResult } from "../Type/api_type";

let mel = {
	request: document.getElementById("RESET_REQUEST")! as HTMLDivElement,
	start: document.getElementById("RESET_START")! as HTMLDivElement,
	uid: document.getElementById("RESET_UID")! as HTMLInputElement,
	send_button: document.getElementById("RESET_SEND")! as HTMLButtonElement,
	totp: document.getElementById("RESET_TOTP")! as HTMLDivElement,
	totp_code: document.getElementById("RESET_TOTP_CODE")! as HTMLInputElement,
	totp_send_button: document.getElementById("RESET_TOTP_SEND")! as HTMLButtonElement,
	totp_skip_button: document.getElementById("RESET_TOTP_SKIP")! as HTMLButtonElement,
	sent: document.getElementById("RESET_SENT")! as HTMLDivElement,
	result: {
		root: document.getElementById("RESET_RESULT")! as HTMLDivElement,
		wait: document.getElementById("RESET_RESULT_WAIT")! as HTMLDivElement,
		confirm: document.getElementById("RESET_RESULT_CONFIRM")! as HTMLDivElement,
		execute_button: document.getElementById("RESET_EXECUTE")! as HTMLButtonElement,
		ok: document.getElementById("RESET_RESULT_OK")! as HTMLDivElement,
		password: document.getElementById("RESET_NEW_PASSWORD")! as HTMLInputElement,
		copy_button: document.getElementById("RESET_COPY")! as HTMLButtonElement,
		error: document.getElementById("RESET_RESULT_ERROR")! as HTMLDivElement
	}
};

let uid: string = "";
let processing: boolean = false;

window.addEventListener("load", async function() {
	//PCならPC用ページへ
	if (is_smartphone() == false) {
		window.location.href = "/secure_reset.html" + window.location.search;
		return;
	}

	dialog_disable_default_css();

	//リセットURLを開いた場合
	const token = new URLSearchParams(location.search).get("token");
	if (token != null) {
		await show_result(token);
		return;
	}

	mel.uid.focus();

	mel.send_button.onclick = start_reset;
	mel.uid.onkeydown = function(e) {
		if (e.key === "Enter") start_reset();
	};

	mel.totp_send_button.onclick = send_totp;
	mel.totp_code.onkeydown = function(e) {
		if (e.key === "Enter") send_totp();
	};

	mel.totp_skip_button.onclick = skip_totp;
});

//処理中は入力とボタンを全部押せなくする
function set_processing(value: boolean) {
	processing = value;
	mel.uid.disabled = value;
	mel.send_button.disabled = value;
	mel.totp_code.disabled = value;
	mel.totp_send_button.disabled = value;
	mel.totp_skip_button.disabled = value;
}

async function start_reset() {
	if (processing) return;

	uid = mel.uid.value.trim();
	if (uid == "") {
		show_dialog("ユーザーIDを入力してください");
		return;
	}

	set_processing(true);
	try {
		await tokenkey_regist();
		const result = await api_post_xml<PostReset>("/api/secure/reset", { UID: uid });
		if (result.STATUS == false) {
			show_dialog("エラー");
			return;
		}

		if (result.TOTP_REQUIRED) {
			mel.totp.style.display = "block";
			mel.totp_code.focus();
		} else {
			show_sent();
		}
	} finally {
		set_processing(false);
	}
}

async function send_totp() {
	if (processing) return;

	const code = mel.totp_code.value.trim();
	if (code == "") {
		show_dialog("TOTPコードを入力してください");
		return;
	}

	set_processing(true);
	try {
		const result = await api_post_xml<StandardAPIResult>("/api/secure/reset", { UID: uid, TOTP_CODE: code });
		if (result.STATUS == false) {
			show_dialog("コードが違います");
			return;
		}

		show_sent();
	} finally {
		set_processing(false);
	}
}

async function skip_totp() {
	if (processing) return;

	set_processing(true);
	try {
		const result = await api_post_xml<StandardAPIResult>("/api/secure/reset", { UID: uid, TOTP_SKIP: true });
		if (result.STATUS == false) {
			show_dialog("エラー");
			return;
		}

		show_sent();
	} finally {
		set_processing(false);
	}
}

function show_sent() {
	mel.start.style.display = "none";
	mel.totp.style.display = "none";
	mel.sent.style.display = "block";
}

async function show_result(token: string) {
	mel.request.style.display = "none";
	mel.result.root.style.display = "block";

	await tokenkey_regist();

	//開いただけではリセットしない。まず有効かだけ確かめる
	try {
		const result = await api_get<GetReset>("/api/secure/reset/" + encodeURIComponent(token));
		if (result.STATUS == false) {
			mel.result.wait.style.display = "none";
			mel.result.error.style.display = "block";
			return;
		}

		mel.result.wait.style.display = "none";
		mel.result.confirm.style.display = "block";
	} catch (e) {
		mel.result.wait.style.display = "none";
		mel.result.error.style.display = "block";
		return;
	}

	mel.result.execute_button.onclick = async function() {
		mel.result.execute_button.disabled = true;

		try {
			const result = await api_post<PostResetConsume>("/api/secure/reset/" + encodeURIComponent(token), new Uint8Array(0));
			if (result.STATUS == false) {
				mel.result.confirm.style.display = "none";
				mel.result.error.style.display = "block";
				return;
			}

			mel.result.password.value = result.PASSWORD;
			mel.result.confirm.style.display = "none";
			mel.result.ok.style.display = "block";
		} catch (e) {
			mel.result.confirm.style.display = "none";
			mel.result.error.style.display = "block";
			return;
		}
	};

	mel.result.copy_button.onclick = async function() {
		await copy_text(mel.result.password.value);

		mel.result.copy_button.textContent = "コピーしました";
		setTimeout(function() {
			mel.result.copy_button.textContent = "コピー";
		}, 1500);
	};
}
