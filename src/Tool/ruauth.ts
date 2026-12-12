import { api_post_xml } from "./api";
import type { StandardAPIResult } from "../Type/api_type";

//RuAuthで要求できる権限(libjrumiserverのPermissionTypeと対応。full・account.secure・account.e2eeは渡さない)
const permission_label_table: { [key: string]: string } = {
	"account.data": "アカウントのデータ",
	"account.follow": "アカウントのフォロー関係",
	"account.block": "アカウントのブロック関係",
	"chat.full": "チャットの全権限",
	"chat.group": "チャットのグループ関係",
	"chat.room": "チャットの部屋関係",
	"chat.message": "チャットのメッセージ関係",
	"chat.dm": "チャットのDM関係"
};

//認証IDとして使える形か(BEのRuAuthService.is_valid_idと合わせる)
export function is_valid_id(id: string | null): id is string {
	if (id == null) return false;
	if (id.length < 32 || id.length > 128) return false;
	return /^[A-Za-z0-9_-]+$/.test(id);
}

export type RuAuthPermission = {
	name: string,
	label: string,
	read: boolean,
	write: boolean
};

//permissionクエリを権限一覧へ変換する。不正な指定があればnull
export function parse_permission(query: string | null): RuAuthPermission[] | null {
	if (query == null || query == "") return null;

	const permission_list: RuAuthPermission[] = [];
	for (const token_raw of query.split(",")) {
		const token = token_raw.trim();
		if (token == "") continue;

		let name = token;
		let read = true;
		let write = true;
		const index = token.lastIndexOf(":");
		if (index >= 0) {
			name = token.substring(0, index);
			const mode = token.substring(index + 1);
			if (mode == "read" || mode == "r") {
				read = true;
				write = false;
			} else if (mode == "write" || mode == "w") {
				read = false;
				write = true;
			} else if (mode == "read+write" || mode == "rw") {
				read = true;
				write = true;
			} else {
				return null;
			}
		}

		const label = permission_label_table[name];
		if (label == undefined) return null;
		permission_list.push({ name: name, label: label, read: read, write: write });
	}

	if (permission_list.length == 0) return null;
	return permission_list;
}

export function permission_mode_text(permission: RuAuthPermission): string {
	if (permission.read && permission.write) return "読み取り+書き込み";
	if (permission.read) return "読み取り";
	return "書き込み";
}

//nameクエリ(アプリ名、自己申告)を表示・送信できる形にする。無い・空ならnull
export function normalize_app_name(query: string | null): string | null {
	if (query == null) return null;
	//制御文字を除去し、BEの上限(256文字)に合わせて切る
	const name = query.replace(/[\u0000-\u001F\u007F]/g, "").trim().substring(0, 256);
	if (name == "") return null;
	return name;
}

//承認・拒否をアカウントBEへ送る
export async function send_approval(id: string, permission_query: string, approve: boolean, name: string | null): Promise<boolean> {
	let path = "/api/auth/" + encodeURIComponent(id) + "/?permission=" + encodeURIComponent(permission_query);
	if (name != null) path += "&name=" + encodeURIComponent(name);
	const result = await api_post_xml<StandardAPIResult>(path, { APPROVE: approve });
	return result.STATUS == true;
}
