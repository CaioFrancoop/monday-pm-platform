export type MondayColumnValue = {
  id: string;
  text: string | null;
  type: string;
  value: string | null;
  column: {
    id: string;
    title: string;
    type: string;
  } | null;
};

export type MondayUpdate = {
  id: string;
  body: string;
  created_at: string;
  creator: { name: string } | null;
};

type MondayItemBase = {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
  column_values: MondayColumnValue[];
  updates: MondayUpdate[];
};

export type MondaySubitem = MondayItemBase;

export type MondayItem = MondayItemBase & {
  state: string;
  group: { id: string; title: string } | null;
  subitems?: MondaySubitem[];
};

export type MondayBoardOwner = {
  id: string;
  name: string;
  email: string;
};

export type MondayBoardInfo = {
  id: string;
  name: string;
  state: string;
  owners: MondayBoardOwner[];
};

export type MondayBoardWithItems = {
  id: string;
  name: string;
  owners: MondayBoardOwner[];
  items: MondayItem[];
};
