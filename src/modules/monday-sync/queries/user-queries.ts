export const GET_USERS_BY_IDS = /* GraphQL */ `
  query GetUsersByIds($ids: [ID!]) {
    users(ids: $ids) {
      id
      name
      email
    }
  }
`;
