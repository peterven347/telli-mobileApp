const DataSchema = {
    name: "Data",
    primaryKey: "id",
    properties: {
        id: "objectId",
        domain_id: "objectId",
        sector_id: "objectId",
        creator_id: "objectId",
        createdAt: "int",
        type: "string",
        _id: "string?",
        note: "string?",
        uri: "string?",
        size: "int?"
    },
}

const MemberSchema = {
    name: 'Member',
    properties: {
        _id: "objectId",
        user_name: "string",
        isAdmin: "bool"
    }
};
const SectorSchema = {
    name: "Sector",
    primaryKey: "_id",
    properties: {
        _id: "objectId",
        domain_id: "objectId",
        title: "string",
        status: "string",
        members: "Member[]",
        lastMessageId: "objectId?",
        publicKey: "string?",
        time: "int?",
        unread: { type: "int", default: 0 },
        isMember: { type: "bool", default: true },
    },
}

const DomainSchema = {
    name: "Domain",
    primaryKey: "_id",
    properties: {
        _id: "objectId",
        name: "string",
        settings: "mixed{}",
        unread: { type: "int", default: 0 },
        time: { type: "int", default: Date.now },
        pinned: { type: "bool", default: false },
    },
}

export const schemas = [DataSchema, MemberSchema, SectorSchema, DomainSchema]

