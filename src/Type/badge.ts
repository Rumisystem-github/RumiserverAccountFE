export type Badge = {
	ID: string,
	TYPE: string,
	ADDED_AT: string
};

export type GetBadge = {
	STATUS: boolean,
	//XMLでは1件のときオブジェクト、複数件のとき配列、0件のとき欠ける
	BADGE_LIST?: Badge | Badge[]
};

//バッジタイプの表示名。知らないタイプはタイプ名をそのまま出す
export function badge_label(type: string): string {
	switch (type) {
		case "None": {
			return "不明";
		}

		case "Admin": {
			return "るみ鯖運営";
		}

		case "RSVDeveloper": {
			return "るみ鯖開発者";
		}

		case "RSVModerator": {
			return "るみ鯖運営";
		}

		case "Indian": {
			return "先住民";
		}
	}

	return type;
}
