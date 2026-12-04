import { show_dialog, show_yes_no } from "webdialog";
import { init } from "./main";
import { api_get, api_post_xml } from "../Tool/api";
import { copy_text } from "../Tool/clipboard";
import type { GetTotp, PostPassword, PostPrepareTotp } from "../Type/api_type";
import { Qrean } from "qrean";

let mel = {
	totp: {
		status: {
			nosetting: document.getElementById("TOTP_STATUS_NOSETTING")! as HTMLDivElement,
			ok: document.getElementById("TOTP_STATUS_OK")! as HTMLDivElement
		},
		prepare: {
			parent: document.getElementById("TOTP_SETTING_PREPARE")! as HTMLDivElement,
			setting_button: document.getElementById("TOTP_SETTING")! as HTMLButtonElement
		},
		final: {
			parent: document.getElementById("TOTP_SETTING_FINAL")! as HTMLDivElement,
			qr: document.getElementById("TOTP_SETTING_FINAL_QR")! as HTMLImageElement,
			url: document.getElementById("TOTP_SETTING_FINAL_URL")! as HTMLAnchorElement,
			key: document.getElementById("TOTP_SETTING_FINAL_KEY")! as HTMLInputElement,
			code: document.getElementById("TOTP_SETTING_FINAL_CODE")! as HTMLInputElement,
			next_button: document.getElementById("TOTP_SETTING_FINAL_NEXT")! as HTMLButtonElement
		},
		delete_button: document.getElementById("TOTP_DELETE")! as HTMLButtonElement
	},
	password: {
		change_button: document.getElementById("PASSWORD_CHANGE")! as HTMLButtonElement,
		form: document.getElementById("PASSWORD_FORM")! as HTMLDivElement,
		current: document.getElementById("PASSWORD_CURRENT")! as HTMLInputElement,
		do_button: document.getElementById("PASSWORD_CHANGE_DO")! as HTMLButtonElement,
		done: document.getElementById("PASSWORD_DONE")! as HTMLDivElement,
		generated: document.getElementById("PASSWORD_GENERATED")! as HTMLInputElement,
		copy_button: document.getElementById("PASSWORD_COPY")! as HTMLButtonElement
	}
};

window.addEventListener("load", async function() {
	await init();

	const totp_status = await api_get<GetTotp>("/api/secure/totp");
	if (totp_status.SETTINGED) {
		mel.totp.status.ok.style.display = "block";
	} else {
		mel.totp.status.nosetting.style.display = "block";
	}

	mel.totp.prepare.setting_button.onclick = async function() {
		const totp_prepare = await api_post_xml<PostPrepareTotp>("/api/secure/totp", {});
		if (totp_prepare.STATUS == false) {
			show_dialog("エラー");
			return;
		}

		mel.totp.prepare.parent.style.display = "none";
		mel.totp.final.parent.style.display = "block";

		mel.totp.final.url.href = totp_prepare.URL;
		mel.totp.final.key.value = totp_prepare.KEY_BASE32;

		//QR
		const qrean = new Qrean();
		const img = await qrean.encode(totp_prepare.URL) as any;
		const qr_canvas = document.createElement("canvas");
		qr_canvas.width = img.width;
		qr_canvas.height = img.height;
		const ctx = qr_canvas.getContext("2d")!;
		ctx.putImageData(new ImageData(img.data, img.width, img.height), 0, 0);

		mel.totp.final.qr.src = qr_canvas.toDataURL("image/png");
	}

	mel.totp.final.next_button.onclick = async function() {
		const totp_final = await api_post_xml<PostPrepareTotp>("/api/secure/totp", { CODE: mel.totp.final.code.value });
		if (totp_final.STATUS == false) {
			show_dialog("エラー");
			return;
		}

		window.location.reload();
	}

	mel.totp.delete_button.onclick = async function () {
		const q = await show_yes_no("マジで削除しますか？この操作は戻せません。");
		if (q) {
			//TODO: 実装する
			show_dialog("//TODO: 実装する");
		}
	}

	mel.password.change_button.onclick = function() {
		mel.password.change_button.style.display = "none";
		mel.password.form.style.display = "block";
		mel.password.current.focus();
	};

	async function change_password() {
		if (mel.password.current.value == "") {
			show_dialog("今のパスワードを入力してください");
			return;
		}

		mel.password.current.disabled = true;
		mel.password.do_button.disabled = true;
		try {
			const result = await api_post_xml<PostPassword>("/api/secure/password", {
				CURRENT_PASSWORD: mel.password.current.value
			});
			if (result.STATUS == false) {
				show_dialog("今のパスワードが違います");
				return;
			}

			mel.password.generated.value = result.PASSWORD;
			mel.password.form.style.display = "none";
			mel.password.done.style.display = "block";
		} finally {
			mel.password.current.disabled = false;
			mel.password.do_button.disabled = false;
		}
	}

	mel.password.do_button.onclick = change_password;
	mel.password.current.onkeydown = function(e) {
		if (e.key === "Enter") change_password();
	};

	mel.password.copy_button.onclick = async function() {
		await copy_text(mel.password.generated.value);

		mel.password.copy_button.textContent = "コピーしました";
		setTimeout(function() {
			mel.password.copy_button.textContent = "コピー";
		}, 1500);
	};
});