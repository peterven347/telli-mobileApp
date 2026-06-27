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
        note: "string?",
        type: "string?",
        uri: "string?",
        dateInfo: "string?",
        deleted: "bool?"
    },
}

const SectorSchema = {
    name: "Sector",
    primaryKey: "_id",
    properties: {
        _id: "string",
        domain_id: "string",
        title: "string",
        status: "string",
        publicKey: "string?",
        // img: "string?", // remove, use user id on server
        time: "int?",
        unread: { type: "int", default: 0 },
    },
}

const DomainSchema = {
    name: "Domain",
    primaryKey: "_id",
    properties: {
        _id: "string",
        name: "string",
        img: "string?",
        pinned: { type: "bool", default: false },
        settings: "mixed{}",
        time: { type: "int", default: Date.now },
    },
}

export const schemas = [DataSchema, SectorSchema, DomainSchema]

