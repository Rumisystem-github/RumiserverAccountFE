import { api_get } from "./api";
import { badge_label } from "../Type/badge";
import type { Badge, GetBadge } from "../Type/badge";

/**
 * ユーザーのバッジ一覧を取得します
 *
 * @param user_id ユーザー内部ID
 */
export async function get_badge_list(user_id: string): Promise<Badge[]> {
	const result = await api_get<GetBadge>("/api/user/" + user_id + "/badge");

	if (result.STATUS == false) return [];
	if (result.BADGE_LIST == undefined) return [];
	if (Array.isArray(result.BADGE_LIST)) return result.BADGE_LIST;

	return [result.BADGE_LIST];
}

/**
 * バッジ一覧を指定した要素へ描画します
 *
 * @param el 描画先の要素
 * @param badge_list バッジ一覧
 */
export function render_badge(el: HTMLElement, badge_list: Badge[]) {
	el.innerHTML = "";

	for (const badge of badge_list) {
		const span = document.createElement("SPAN");
		span.className = "BADGE BADGE_" + badge.TYPE.toUpperCase();
		span.innerText = badge_label(badge.TYPE);
		span.title = badge.ADDED_AT;
		el.appendChild(span);
	}
}
