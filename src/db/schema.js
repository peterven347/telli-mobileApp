const DataSchema = {
    name: "Data",
    primaryKey: "id",
    properties: {
        id: "objectId",
        _id: "string?",
        domain_id: "string",
        sector_id: "string",
        creator_id: "string",
        createdAt: "int",
        type: "string",
        note: "string?",
        uri: "string?",
        size: "int?"
    },
}

const MemberSchema = {
    name: 'Member',
    properties: {
        _id: "string",
        user_name: "string",
        role: "string"
    }
};
const SectorSchema = {
    name: "Sector",
    primaryKey: "_id",
    properties: {
        _id: "string",
        domain_id: "string",
        title: "string",
        status: "string",
        members: "Member[]",
        isMember: { type: "bool", default: true },
        unread: { type: "int", default: 0 },
        lastViewedMessageId: "string?",
        publicKey: "string?",
        time: "int?",
    },
}

const DomainSchema = {
    name: "Domain",
    primaryKey: "_id",
    properties: {
        _id: "string",
        name: "string",
        pinned: { type: "bool", default: false },
        settings: "mixed{}",
        time: { type: "int", default: Date.now },
    },
}

export const schemas = [DataSchema, MemberSchema, SectorSchema, DomainSchema]

