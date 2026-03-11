const API_BASE_URL = 'http://127.0.0.1:3001/api';
const GRAPHQL_URL = 'http://127.0.0.1:3001/graphql';

// Helper function for GraphQL calls
const graphqlCall = async (query, variables = {}) => {
    try {
        const response = await fetch(GRAPHQL_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ query, variables }),
        });

        const result = await response.json();

        if (result.errors) {
            console.error('GraphQL Errors:', result.errors);
            throw new Error(result.errors[0].message);
        }

        return result.data;
    } catch (error) {
        console.error('GraphQL call failed:', error);
        throw error;
    }
};

// Inventory API
export const inventoryAPI = {
    getAll: async () => {
        const data = await graphqlCall(`
            query {
                items {
                    raw
                }
            }
        `);
        return data.items.map(item => JSON.parse(item.raw));
    },
    save: (items) => graphqlCall(`
        mutation($dataJson: String!) {
            saveInventory(dataJson: $dataJson)
        }
    `, { dataJson: JSON.stringify(items) }),
};

// History API
export const historyAPI = {
    getAll: async () => {
        const data = await graphqlCall(`
            query {
                history {
                    raw
                }
            }
        `);
        return data.history.map(item => JSON.parse(item.raw));
    },
    save: (entries) => graphqlCall(`
        mutation($dataJson: String!) {
            saveHistory(dataJson: $dataJson)
        }
    `, { dataJson: JSON.stringify(entries) }),
};

// Warehouse API
export const warehouseAPI = {
    getAll: async () => {
        const data = await graphqlCall(`
            query {
                warehouse {
                    raw
                }
            }
        `);
        return data.warehouse.map(item => JSON.parse(item.raw));
    },
    save: (stock) => graphqlCall(`
        mutation($dataJson: String!) {
            saveWarehouseStock(dataJson: $dataJson)
        }
    `, { dataJson: JSON.stringify(stock) }),
};

// Users API
export const usersAPI = {
    getAll: async () => {
        const data = await graphqlCall(`
            query {
                users {
                    raw
                }
            }
        `);
        return data.users.map(item => JSON.parse(item.raw));
    },
    save: (users) => graphqlCall(`
        mutation($dataJson: String!) {
            saveUsers(dataJson: $dataJson)
        }
    `, { dataJson: JSON.stringify(users) }),
};

// Vendors API
export const vendorsAPI = {
    getAll: async () => {
        const data = await graphqlCall(`
            query {
                vendors {
                    raw
                }
            }
        `);
        return data.vendors.map(v => JSON.parse(v.raw));
    },
    save: (vendors) => graphqlCall(`
        mutation($dataJson: String!) {
            saveVendors(dataJson: $dataJson)
        }
    `, { dataJson: JSON.stringify(vendors) }),
};

// Purchase Orders API
export const purchaseOrdersAPI = {
    getAll: async () => {
        const data = await graphqlCall(`
            query {
                purchaseOrders {
                    raw
                }
            }
        `);
        return data.purchaseOrders.map(po => JSON.parse(po.raw));
    },
    save: (orders) => graphqlCall(`
        mutation($dataJson: String!) {
            savePurchaseOrders(dataJson: $dataJson)
        }
    `, { dataJson: JSON.stringify(orders) }),
};

// Company Profile API
export const companyProfileAPI = {
    get: async () => {
        const data = await graphqlCall(`
            query {
                companyProfile {
                    name address gstin phone email logo
                }
            }
        `);
        return data.companyProfile;
    },
    save: (profile) => graphqlCall(`
        mutation($dataJson: String!) {
            saveCompanyProfile(dataJson: $dataJson)
        }
    `, { dataJson: JSON.stringify(profile) }),
};

// Units API
export const unitsAPI = {
    getAll: async () => {
        const data = await graphqlCall(`
            query {
                units {
                    raw
                }
            }
        `);
        return data.units.map(u => JSON.parse(u.raw));
    },
    save: (units) => graphqlCall(`
        mutation($dataJson: String!) {
            saveUnits(dataJson: $dataJson)
        }
    `, { dataJson: JSON.stringify(units) }),
};

// Tracking API
export const trackingAPI = {
    getAll: async () => {
        const response = await fetch(`${API_BASE_URL}/tracking`);
        return await response.json();
    },
    save: (history) => graphqlCall(`
        mutation($dataJson: String!) {
            saveTrackingHistory(dataJson: $dataJson)
        }
    `, { dataJson: JSON.stringify(history) }),
};

// Settings API
export const settingsAPI = {
    get: async (key) => {
        const response = await fetch(`${API_BASE_URL}/settings/${key}`);
        return await response.json();
    },
    save: (key, value) => graphqlCall(`
        mutation($key: String!, $value: String!) {
            saveSetting(key: $key, value: $value)
        }
    `, { key, value }),
};

// Bulk sync API
export const syncAPI = {
    syncAll: (data) => {
        // Complex sync is easier in REST or requires complex mutation. 
        // We'll keep REST for bulk sync if needed, but the app usually uses individual saves.
        return fetch(`${API_BASE_URL}/sync`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        }).then(r => r.json());
    },
};

// Admin/DB API
export const adminAPI = {
    getStats: async () => {
        const data = await graphqlCall(`
            query {
                stats {
                    inventory history warehouse users tracking size_bytes
                }
            }
        `);
        return data.stats;
    },
    getBackupUrl: () => `${API_BASE_URL}/admin/backup`,
};

// Health check
export const healthCheck = () => fetch(`${API_BASE_URL}/health`).then(r => r.json());
