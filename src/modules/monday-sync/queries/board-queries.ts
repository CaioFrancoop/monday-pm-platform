export const GET_BOARD_INFO = /* GraphQL */ `
  query GetBoardInfo($boardId: [ID!]) {
    boards(ids: $boardId) {
      id
      name
      state
      owners {
        id
        name
        email
      }
    }
  }
`;

const COLUMN_VALUE_FIELDS = /* GraphQL */ `
  id
  text
  type
  value
  column {
    id
    title
    type
  }
`;

const ITEM_FIELDS = /* GraphQL */ `
  id
  name
  state
  created_at
  updated_at
  group {
    id
    title
  }
  column_values {
    ${COLUMN_VALUE_FIELDS}
  }
  subitems {
    id
    name
    created_at
    updated_at
    column_values {
      ${COLUMN_VALUE_FIELDS}
    }
    updates {
      id
      body
      created_at
      creator {
        name
      }
    }
  }
  updates {
    id
    body
    created_at
    creator {
      name
    }
  }
`;

export const GET_BOARD_ITEMS_FIRST_PAGE = /* GraphQL */ `
  query GetBoardItemsFirstPage($boardId: [ID!], $limit: Int!) {
    boards(ids: $boardId) {
      id
      name
      owners {
        id
        name
        email
      }
      items_page(limit: $limit) {
        cursor
        items {
          ${ITEM_FIELDS}
        }
      }
    }
  }
`;

export const GET_NEXT_ITEMS_PAGE = /* GraphQL */ `
  query GetNextItemsPage($cursor: String!, $limit: Int!) {
    next_items_page(cursor: $cursor, limit: $limit) {
      cursor
      items {
        ${ITEM_FIELDS}
      }
    }
  }
`;

export const LIST_BOARDS_BY_NAME = /* GraphQL */ `
  query ListBoardsByName($limit: Int!) {
    boards(limit: $limit, order_by: created_at) {
      id
      name
    }
  }
`;

export const GET_BOARD_PHASE_STRUCTURE_FIRST_PAGE = /* GraphQL */ `
  query GetBoardPhaseStructureFirstPage($boardId: [ID!], $limit: Int!) {
    boards(ids: $boardId) {
      groups {
        id
        title
      }
      items_page(limit: $limit) {
        cursor
        items {
          group {
            title
          }
          subitems {
            id
          }
        }
      }
    }
  }
`;

export const GET_NEXT_PHASE_ITEMS_PAGE = /* GraphQL */ `
  query GetNextPhaseItemsPage($cursor: String!, $limit: Int!) {
    next_items_page(cursor: $cursor, limit: $limit) {
      cursor
      items {
        group {
          title
        }
        subitems {
          id
        }
      }
    }
  }
`;
