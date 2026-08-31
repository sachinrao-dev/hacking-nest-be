import { gql } from "graphql-tag";

export const typeDefs = gql`
  type Contact {
    id: ID!
    name: String!
    email: String
    phone: String
    course: String
    message: String
    createdAt: String!
  }

  input ContactInput {
    name: String!
    email: String
    phone: String
    course: String
    message: String
  }

  type ContactResponse {
    success: Boolean!
    message: String!
    contact: Contact
  }

  type Query {
    contacts: [Contact!]!
    contact(id: ID!): Contact
    health: HealthCheck!
  }

  type HealthCheck {
    status: String!
    timestamp: String!
  }

  type Mutation {
    createContact(input: ContactInput!): ContactResponse!
  }
`;