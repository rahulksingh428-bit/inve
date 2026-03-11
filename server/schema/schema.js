const {
    GraphQLObjectType,
    GraphQLString,
    GraphQLSchema,
    GraphQLID,
    GraphQLInt,
    GraphQLList,
    GraphQLBoolean,
    GraphQLFloat,
    GraphQLInputObjectType,
    GraphQLNonNull
} = require('graphql');
const db = require('../database');

// --- TYPES ---

const InventoryItemType = new GraphQLObjectType({
    name: 'InventoryItem',
    fields: () => ({
        id: { type: GraphQLID },
        partNumber: {
            type: GraphQLString,
            resolve: (item) => item.partNumber || item['Part Number']
        },
        name: {
            type: GraphQLString,
            resolve: (item) => item.name || item.Name
        },
        description: { type: GraphQLString },
        category: {
            type: GraphQLString,
            resolve: (item) => item.category || item.Category
        },
        stock: {
            type: GraphQLInt,
            resolve: (item) => item.stock !== undefined ? item.stock : item.Quantity
        },
        minStock: { type: GraphQLInt },
        location: { type: GraphQLString },
        unit: { type: GraphQLString },
        price: {
            type: GraphQLFloat,
            resolve: (item) => item.price !== undefined ? item.price : item.Price
        },
        supplier: { type: GraphQLString },
        lastUpdated: { type: GraphQLString },
        raw: {
            type: GraphQLString,
            resolve: (item) => JSON.stringify(item)
        }
    })
});

const HistoryEntryType = new GraphQLObjectType({
    name: 'HistoryEntry',
    fields: () => ({
        id: { type: GraphQLID },
        type: { type: GraphQLString },
        partNumber: { type: GraphQLString },
        itemName: { type: GraphQLString },
        quantity: { type: GraphQLInt },
        date: { type: GraphQLString },
        user: { type: GraphQLString },
        notes: { type: GraphQLString },
        raw: {
            type: GraphQLString,
            resolve: (item) => JSON.stringify(item)
        }
    })
});

const UserType = new GraphQLObjectType({
    name: 'User',
    fields: () => ({
        username: { type: GraphQLString },
        password: { type: GraphQLString },
        role: { type: GraphQLString },
        phone: { type: GraphQLString },
        raw: {
            type: GraphQLString,
            resolve: (item) => JSON.stringify(item)
        }
    })
});

const WarehouseStockType = new GraphQLObjectType({
    name: 'WarehouseStock',
    fields: () => ({
        id: { type: GraphQLID },
        itemId: { type: GraphQLID },
        source: { type: GraphQLString },
        location: { type: GraphQLString },
        quantity: { type: GraphQLInt },
        date: { type: GraphQLString },
        reference: { type: GraphQLString },
        status: { type: GraphQLString },
        raw: {
            type: GraphQLString,
            resolve: (item) => JSON.stringify(item)
        }
    })
});

const VendorType = new GraphQLObjectType({
    name: 'Vendor',
    fields: () => ({
        id: { type: GraphQLID },
        name: { type: GraphQLString },
        address: { type: GraphQLString },
        gstin: { type: GraphQLString },
        phone: { type: GraphQLString },
        email: { type: GraphQLString },
        contactPerson: { type: GraphQLString },
        raw: {
            type: GraphQLString,
            resolve: (item) => JSON.stringify(item)
        }
    })
});

const PurchaseOrderItemType = new GraphQLObjectType({
    name: 'PurchaseOrderItem',
    fields: () => ({
        id: { type: GraphQLID },
        itemId: { type: GraphQLID },
        name: { type: GraphQLString },
        partNumber: { type: GraphQLString },
        quantity: { type: GraphQLInt },
        unit: { type: GraphQLString },
        price: { type: GraphQLFloat },
        total: { type: GraphQLFloat }
    })
});

const PurchaseOrderType = new GraphQLObjectType({
    name: 'PurchaseOrder',
    fields: () => ({
        id: { type: GraphQLID },
        orderId: { type: GraphQLString },
        date: { type: GraphQLString },
        vendorId: { type: GraphQLID },
        vendorName: { type: GraphQLString },
        items: { type: new GraphQLList(PurchaseOrderItemType) },
        subtotal: { type: GraphQLFloat },
        taxPercent: { type: GraphQLFloat },
        taxAmount: { type: GraphQLFloat },
        discountPercent: { type: GraphQLFloat },
        discountAmount: { type: GraphQLFloat },
        shipping: { type: GraphQLFloat },
        total: { type: GraphQLFloat },
        status: { type: GraphQLString },
        notes: { type: GraphQLString },
        raw: {
            type: GraphQLString,
            resolve: (item) => JSON.stringify(item)
        }
    })
});

const UnitType = new GraphQLObjectType({
    name: 'Unit',
    fields: () => ({
        name: { type: GraphQLString },
        phone: { type: GraphQLString },
        raw: {
            type: GraphQLString,
            resolve: (item) => JSON.stringify(item)
        }
    })
});

const CompanyProfileType = new GraphQLObjectType({
    name: 'CompanyProfile',
    fields: () => ({
        name: { type: GraphQLString },
        address: { type: GraphQLString },
        gstin: { type: GraphQLString },
        phone: { type: GraphQLString },
        email: { type: GraphQLString },
        logo: { type: GraphQLString }
    })
});

const DatabaseStatsType = new GraphQLObjectType({
    name: 'DatabaseStats',
    fields: () => ({
        inventory: { type: GraphQLInt },
        history: { type: GraphQLInt },
        warehouse: { type: GraphQLInt },
        users: { type: GraphQLInt },
        tracking: { type: GraphQLInt },
        size_bytes: { type: GraphQLInt }
    })
});

// --- INPUT TYPES FOR MUTATIONS ---

const InventoryItemInput = new GraphQLInputObjectType({
    name: 'InventoryItemInput',
    fields: {
        id: { type: GraphQLID },
        partNumber: { type: GraphQLString },
        name: { type: GraphQLString },
        description: { type: GraphQLString },
        category: { type: GraphQLString },
        stock: { type: GraphQLInt },
        minStock: { type: GraphQLInt },
        location: { type: GraphQLString },
        unit: { type: GraphQLString },
        price: { type: GraphQLFloat },
        supplier: { type: GraphQLString },
        lastUpdated: { type: GraphQLString }
    }
});

const HistoryEntryInput = new GraphQLInputObjectType({
    name: 'HistoryEntryInput',
    fields: {
        id: { type: GraphQLID },
        type: { type: GraphQLString },
        partNumber: { type: GraphQLString },
        itemName: { type: GraphQLString },
        quantity: { type: GraphQLInt },
        date: { type: GraphQLString },
        user: { type: GraphQLString },
        notes: { type: GraphQLString }
    }
});

const UserInput = new GraphQLInputObjectType({
    name: 'UserInput',
    fields: {
        username: { type: GraphQLString },
        password: { type: GraphQLString },
        role: { type: GraphQLString },
        phone: { type: GraphQLString }
    }
});

const WarehouseStockInput = new GraphQLInputObjectType({
    name: 'WarehouseStockInput',
    fields: {
        id: { type: GraphQLID },
        itemId: { type: GraphQLID },
        source: { type: GraphQLString },
        location: { type: GraphQLString },
        quantity: { type: GraphQLInt },
        date: { type: GraphQLString },
        reference: { type: GraphQLString },
        status: { type: GraphQLString }
    }
});

// --- ROOT QUERY ---

const RootQuery = new GraphQLObjectType({
    name: 'RootQueryType',
    fields: {
        items: {
            type: new GraphQLList(InventoryItemType),
            resolve: async () => await db.getAllInventory()
        },
        item: {
            type: InventoryItemType,
            args: { id: { type: GraphQLID } },
            async resolve(parent, args) {
                const items = await db.getAllInventory();
                return items.find(i => i.id == args.id);
            }
        },
        history: {
            type: new GraphQLList(HistoryEntryType),
            resolve: async () => await db.getAllHistory()
        },
        warehouse: {
            type: new GraphQLList(WarehouseStockType),
            resolve: async () => await db.getAllWarehouseStock()
        },
        users: {
            type: new GraphQLList(UserType),
            resolve: async () => await db.getAllUsers()
        },
        stats: {
            type: DatabaseStatsType,
            resolve: async () => await db.getDatabaseStats()
        },
        vendors: {
            type: new GraphQLList(VendorType),
            resolve: async () => await db.getAllVendors()
        },
        purchaseOrders: {
            type: new GraphQLList(PurchaseOrderType),
            resolve: async () => await db.getAllPurchaseOrders()
        },
        companyProfile: {
            type: CompanyProfileType,
            resolve: async () => await db.getCompanyProfile()
        },
        units: {
            type: new GraphQLList(UnitType),
            resolve: async () => await db.getAllUnits()
        }
    }
});

// --- MUTATIONS ---

const Mutation = new GraphQLObjectType({
    name: 'Mutation',
    fields: {
        saveInventory: {
            type: GraphQLBoolean,
            args: { dataJson: { type: new GraphQLNonNull(GraphQLString) } },
            async resolve(parent, { dataJson }) {
                await db.saveInventory(JSON.parse(dataJson));
                return true;
            }
        },
        saveHistory: {
            type: GraphQLBoolean,
            args: { dataJson: { type: new GraphQLNonNull(GraphQLString) } },
            async resolve(parent, { dataJson }) {
                await db.saveHistory(JSON.parse(dataJson));
                return true;
            }
        },
        saveWarehouseStock: {
            type: GraphQLBoolean,
            args: { dataJson: { type: new GraphQLNonNull(GraphQLString) } },
            async resolve(parent, { dataJson }) {
                await db.saveWarehouseStock(JSON.parse(dataJson));
                return true;
            }
        },
        saveUsers: {
            type: GraphQLBoolean,
            args: { dataJson: { type: new GraphQLNonNull(GraphQLString) } },
            async resolve(parent, { dataJson }) {
                await db.saveUsers(JSON.parse(dataJson));
                return true;
            }
        },
        saveTrackingHistory: {
            type: GraphQLBoolean,
            args: { dataJson: { type: new GraphQLNonNull(GraphQLString) } },
            async resolve(parent, { dataJson }) {
                try {
                    await db.saveTrackingHistory(JSON.parse(dataJson));
                    return true;
                } catch (e) {
                    return false;
                }
            }
        },
        saveSetting: {
            type: GraphQLBoolean,
            args: {
                key: { type: new GraphQLNonNull(GraphQLString) },
                value: { type: new GraphQLNonNull(GraphQLString) }
            },
            async resolve(parent, { key, value }) {
                await db.saveSetting(key, value);
                return true;
            }
        },
        saveVendors: {
            type: GraphQLBoolean,
            args: { dataJson: { type: new GraphQLNonNull(GraphQLString) } },
            async resolve(parent, { dataJson }) {
                await db.saveVendors(JSON.parse(dataJson));
                return true;
            }
        },
        savePurchaseOrders: {
            type: GraphQLBoolean,
            args: { dataJson: { type: new GraphQLNonNull(GraphQLString) } },
            async resolve(parent, { dataJson }) {
                await db.savePurchaseOrders(JSON.parse(dataJson));
                return true;
            }
        },
        saveCompanyProfile: {
            type: GraphQLBoolean,
            args: { dataJson: { type: new GraphQLNonNull(GraphQLString) } },
            async resolve(parent, { dataJson }) {
                await db.saveCompanyProfile(JSON.parse(dataJson));
                return true;
            }
        },
        saveUnits: {
            type: GraphQLBoolean,
            args: { dataJson: { type: new GraphQLNonNull(GraphQLString) } },
            async resolve(parent, { dataJson }) {
                await db.saveUnits(JSON.parse(dataJson));
                return true;
            }
        }
    }
});

module.exports = new GraphQLSchema({
    query: RootQuery,
    mutation: Mutation
});
