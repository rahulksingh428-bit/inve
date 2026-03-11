import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import { Menu, Plus, Trash2, Edit2, Save, X, FileUp, Tags, ChevronUp, ChevronDown, ArrowUpDown, FileDown, RefreshCw, Settings as SettingsIcon, Layout, QrCode, Printer, Truck, AlertTriangle, ArrowRightCircle, Globe, History as HistoryIcon, BarChart3, Users, Factory, Phone, HardDrive, Download, Shield, ClipboardCheck } from 'lucide-react';
import * as XLSX from 'xlsx';

// Page Components (Static Imports)
import Dashboard from './pages/Dashboard';
import Inventory from './pages/Inventory';
import StockIn from './pages/StockIn';
import StockOut from './pages/StockOut';
import History from './pages/History';
import Analytics from './pages/Analytics';
import Warehouse from './pages/Warehouse';
import Settings from './pages/Settings';
import Approvals from './pages/Approvals';
import PurchaseOrder from './pages/PurchaseOrder';
import Login from './pages/Login';

import {
  inventoryAPI, historyAPI, warehouseAPI, usersAPI,
  trackingAPI, settingsAPI, syncAPI,
  vendorsAPI, purchaseOrdersAPI, companyProfileAPI, unitsAPI
} from './services/api';

function App() {
  // --- Backend Connection State ---
  const [backendConnected, setBackendConnected] = useState(false);
  const [isLoadingFromBackend, setIsLoadingFromBackend] = useState(true);

  // --- Auth State ---
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  // --- Users State (Persisted) ---
  const [users, setUsers] = useState(() => {
    const saved = localStorage.getItem('ef-users');
    return saved ? JSON.parse(saved) : [
      { username: 'admin', password: 'admin', role: 'Admin' }
    ];
  });

  // --- Inventory State (Persisted) ---
  const [inventory, setInventory] = useState(() => {
    const saved = localStorage.getItem('ef-inventory-data');
    if (!saved) return [];
    try {
      const data = JSON.parse(saved);
      // Migration: Ensure all items use partNumber instead of sku
      return data.map(item => ({
        ...item,
        partNumber: item.partNumber || item.sku || 'N/A'
      }));
    } catch (e) {
      console.error("Error loading inventory:", e);
      return [];
    }
  });

  // --- History State (Persisted) ---
  const [history, setHistory] = useState(() => {
    const saved = localStorage.getItem('ef-inventory-history');
    if (!saved) return [];
    try {
      const data = JSON.parse(saved);
      // Migration: Ensure all history entries use itemPartNumber instead of itemSku
      return data.map(entry => ({
        ...entry,
        itemPartNumber: entry.itemPartNumber || entry.itemSku || 'N/A'
      }));
    } catch (e) {
      console.error("Error loading history:", e);
      return [];
    }
  });

  // --- Warehouse State (Persisted) ---
  const [units, setUnits] = useState(() => {
    const saved = localStorage.getItem('ef-units');
    const defaultUnits = [
      { name: 'Manufacturing Unit A', phone: '' },
      { name: 'BMS Assembly Unit', phone: '' }
    ];
    if (!saved) return defaultUnits;
    try {
      const data = JSON.parse(saved);
      if (!Array.isArray(data)) return defaultUnits;
      // Aggressive Migration: Ensure everything is an object { name, phone }
      return data.map(unit => {
        if (typeof unit === 'string') return { name: unit, phone: '' };
        if (unit && typeof unit === 'object' && unit.name) {
          return { name: unit.name, phone: unit.phone || '' };
        }
        return null;
      }).filter(Boolean);
    } catch (e) {
      return defaultUnits;
    }
  });

  const [warehouseStock, setWarehouseStock] = useState(() => {
    const saved = localStorage.getItem('ef-warehouse-stock');
    return saved ? JSON.parse(saved) : [];
  });

  // --- Categories State (Persisted) ---
  const [categories, setCategories] = useState(() => {
    const saved = localStorage.getItem('ef-categories');
    return saved ? JSON.parse(saved) : ['Diode', 'Capacitor', 'Resistor', 'IC', 'Connector', 'PCB'];
  });

  // --- Measure Units State (Persisted) ---
  const [measureUnits, setMeasureUnits] = useState(() => {
    const saved = localStorage.getItem('ef-measure-units');
    return saved ? JSON.parse(saved) : ['pcs', 'kg', 'liter', 'box', 'roll', 'meter', 'set'];
  });

  // --- Courier API Key (Persisted) ---
  const [courierApiKey, setCourierApiKey] = useState(() => {
    return localStorage.getItem('ef-courier-api-key') || '';
  });

  // --- Tracking History (Persisted) ---
  const [trackingHistory, setTrackingHistory] = useState(() => {
    const saved = localStorage.getItem('ef-tracking-history');
    return saved ? JSON.parse(saved) : {};
  });

  // --- Purchase Order & Vendor State (Persisted) ---
  const [vendors, setVendors] = useState(() => {
    const saved = localStorage.getItem('ef-vendors');
    return saved ? JSON.parse(saved) : [];
  });

  const [purchaseOrders, setPurchaseOrders] = useState(() => {
    const saved = localStorage.getItem('ef-purchase-orders');
    return saved ? JSON.parse(saved) : [];
  });

  const [companyProfile, setCompanyProfile] = useState(() => {
    const saved = localStorage.getItem('ef-company-profile');
    return saved ? JSON.parse(saved) : {
      name: 'Your Company Name',
      address: 'Line 1, Line 2, City, State, Country\nPIN: 000000',
      gstin: '',
      phone: '',
      email: ''
    };
  });

  // --- Dynamic Headers State (Persisted) ---
  const [headers, setHeaders] = useState(() => {
    const saved = localStorage.getItem('ef-inventory-headers');
    return saved ? JSON.parse(saved) : ['Part Number', 'Name', 'Unit', 'Category', 'Quantity', 'Price', 'Status'];
  });

  const handleAddHeader = (newHeader) => {
    if (headers.find(h => h.toLowerCase() === newHeader.toLowerCase())) {
      alert('Column already exists');
      return;
    }
    setHeaders([...headers, newHeader]);
  };

  const handleDeleteHeader = (headerName) => {
    const protectedHeaders = ['status', 'part number', 'pn', 'sku', 'name', 'quantity', 'qty'];
    if (protectedHeaders.includes(headerName.toLowerCase())) {
      alert('Cannot delete core system columns');
      return;
    }
    if (window.confirm(`Delete column "${headerName}"? Data for this column will be hidden.`)) {
      setHeaders(headers.filter(h => h !== headerName));
    }
  };

  // --- UI State ---
  const [activeModule, setActiveModule] = useState('dashboard');
  const [activeTransferItem, setActiveTransferItem] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // --- Data Normalization Helper (Optimized) ---
  const normalizeItem = useCallback((item, currentHeaders) => {
    if (!item) return item;
    const newItem = { ...item };

    // Cached key mapping for speed
    const mappings = {
      'partNumber': ['Part Number', 'PN', 'SKU', 'Item Code'],
      'stock': ['Quantity', 'Qty', 'Stock', 'Count'],
      'price': ['Price', 'Rate', 'Cost', 'Unit Price'],
      'name': ['Name', 'Item Name', 'Description'],
      'category': ['Category', 'Type', 'Group']
    };

    // Only iterate once through current headers
    const headerMap = {};
    currentHeaders.forEach(h => {
      const lowH = h.toLowerCase();
      headerMap[lowH] = h;
    });

    Object.entries(mappings).forEach(([legacyKey, displayOptions]) => {
      if (newItem[legacyKey] !== undefined) {
        const match = displayOptions.find(opt => headerMap[opt.toLowerCase()]);
        if (match) {
          const actualHeader = headerMap[match.toLowerCase()];
          if (!newItem[actualHeader]) {
            newItem[actualHeader] = newItem[legacyKey];
          }
        }
      }
    });

    return newItem;
  }, []);

  // Load data from backend on startup (Authenticated Only)
  useEffect(() => {
    const loadFromBackend = async () => {
      try {
        console.log('🔄 Loading data from backend...');

        // Load all data from backend
        const [inventoryData, historyData, warehouseData, unitsData, usersData, trackingData, vendorsData, poData, profileData, headersData] = await Promise.all([
          inventoryAPI.getAll(),
          historyAPI.getAll(),
          warehouseAPI.getAll(),
          unitsAPI.getAll(),
          usersAPI.getAll(),
          trackingAPI.getAll(),
          vendorsAPI.getAll(),
          purchaseOrdersAPI.getAll(),
          companyProfileAPI.get(),
          settingsAPI.get('inventory_headers')
        ]);

        // Update state with backend data
        if (headersData && headersData.value) {
          try {
            setHeaders(JSON.parse(headersData.value));
          } catch (e) {
            console.error("Failed to parse headers from backend", e);
          }
        }

        // Normalize with loaded or default headers
        const currentHeaders = (headersData && headersData.value) ? JSON.parse(headersData.value) : headers;
        const normalized = (inventoryData || []).map(item => normalizeItem(item, currentHeaders));
        setInventory(normalized);

        setHistory(historyData || []);
        setWarehouseStock(warehouseData || []);
        setUnits(unitsData && unitsData.length > 0 ? unitsData : units); // Fallback to current if empty
        setVendors(vendorsData || []);
        setPurchaseOrders(poData || []);
        if (profileData) setCompanyProfile(profileData);

        if (usersData && usersData.length > 0) {
          setUsers(usersData.map(u => ({
            username: u.username,
            password: u.password,
            role: u.role,
            phone: u.phone || ''
          })));
        }

        if (trackingData) setTrackingHistory(trackingData);

        setBackendConnected(true);
        console.log('✅ Data loaded from backend successfully');
      } catch (error) {
        console.warn('⚠️ Backend not available, using localStorage:', error.message);
        setBackendConnected(false);
      } finally {
        setIsLoadingFromBackend(false);
      }
    };

    loadFromBackend();
  }, []); // Run once on mount

  // Sync data to backend AND localStorage
  useEffect(() => {
    // Skip initial sync while loading from backend
    if (isLoadingFromBackend) return;

    // Save to localStorage (fallback)
    localStorage.setItem('ef-inventory-data', JSON.stringify(inventory));
    localStorage.setItem('ef-inventory-history', JSON.stringify(history));
    localStorage.setItem('ef-units', JSON.stringify(units));
    localStorage.setItem('ef-warehouse-stock', JSON.stringify(warehouseStock));
    localStorage.setItem('ef-users', JSON.stringify(users));
    localStorage.setItem('ef-categories', JSON.stringify(categories));
    localStorage.setItem('ef-measure-units', JSON.stringify(measureUnits));
    localStorage.setItem('ef-inventory-headers', JSON.stringify(headers));
    localStorage.setItem('ef-courier-api-key', courierApiKey);
    localStorage.setItem('ef-tracking-history', JSON.stringify(trackingHistory));
    localStorage.setItem('ef-vendors', JSON.stringify(vendors));
    localStorage.setItem('ef-purchase-orders', JSON.stringify(purchaseOrders));
    localStorage.setItem('ef-company-profile', JSON.stringify(companyProfile));

    // Sync to backend if connected
    if (backendConnected) {
      const syncToBackend = async () => {
        try {
          await Promise.all([
            inventoryAPI.save(inventory),
            historyAPI.save(history),
            warehouseAPI.save(warehouseStock),
            unitsAPI.save(units),
            usersAPI.save(users),
            trackingAPI.save(trackingHistory),
            vendorsAPI.save(vendors),
            purchaseOrdersAPI.save(purchaseOrders),
            companyProfileAPI.save(companyProfile),
            settingsAPI.save('inventory_headers', JSON.stringify(headers))
          ]);
          console.log('💾 Data synced to backend');
        } catch (error) {
          console.error('Failed to sync to backend:', error);
          setBackendConnected(false);
        }
      };

      // Debounce backend sync
      const timeoutId = setTimeout(syncToBackend, 500);
      return () => clearTimeout(timeoutId);
    }
  }, [inventory, history, units, warehouseStock, users, categories, headers, courierApiKey, trackingHistory, backendConnected, isLoadingFromBackend, vendors, purchaseOrders, companyProfile]);

  // Auth Handlers
  const handleLogin = (user) => {
    setCurrentUser(user);
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setCurrentUser(null);
    setActiveModule('dashboard');
  };

  // User Management
  const handleAddUser = (newUser) => {
    if (users.find(u => u.username === newUser.username)) {
      alert('Username already exists');
      return;
    }
    setUsers([...users, newUser]);
  };

  const handleDeleteUser = (username) => {
    if (username === 'admin') {
      alert('Cannot delete the main Admin account');
      return;
    }
    setUsers(users.filter(u => u.username !== username));
  };

  const handleClearData = () => {
    if (window.confirm('This will clear ALL system data (Inventory, History, Warehouse). Continue?')) {
      setInventory([]);
      setHistory([]);
      setWarehouseStock([]);
      setUnits([
        { name: 'Manufacturing Unit A', phone: '' },
        { name: 'BMS Assembly Unit', phone: '' }
      ]);
      setHeaders(['Part Number', 'Name', 'Category', 'Quantity', 'Price', 'Status']);
    }
  };

  // Approval Handlers
  const handleApprove = (itemId, newStatus) => {
    const role = currentUser?.role;

    // Transition: Pending -> QA Passed
    if (newStatus === 'QA Passed') {
      if (role !== 'Admin' && role !== 'QA Specialist') {
        alert('Access Denied: Only QA Specialists or Admins can perform QA checks.');
        return;
      }
    }
    // Transition: QA Passed -> Verified
    else if (newStatus === 'Verified') {
      if (role !== 'Admin' && role !== 'R&D Engineer') {
        alert('Access Denied: Only R&D Engineers or Admins can perform R&D checks.');
        return;
      }
    } else {
      // Fallback for direct to Verified from Pending (Admin only maybe?) or other cases
      if (role !== 'Admin') {
        alert('Access Denied: Admin access required for this action.');
        return;
      }
    }

    const item = inventory.find(i => i.id === itemId);
    const { name, partNumber } = getDynamicInfo(item);

    setInventory(prev => prev.map(i => {
      if (i.id === itemId) return { ...i, status: newStatus };
      return i;
    }));

    addToHistory('APPROVAL', name, partNumber, 0);
  };

  const handleReject = (itemId) => {
    const role = currentUser?.role;
    if (role !== 'Admin' && role !== 'QA Specialist' && role !== 'R&D Engineer') {
      alert('Access Denied: You do not have permission to reject items.');
      return;
    }

    setInventory(inventory.map(item => {
      if (item.id === itemId) return { ...item, status: 'Rejected' };
      return item;
    }));
  };

  // --- Inventory Handlers ---

  const getDynamicInfo = (item) => {
    if (!item) return { name: 'Unknown', partNumber: 'N/A', quantity: 0, price: 0 };
    const findKey = (keywords) => headers.find(h => keywords.some(k => h.toLowerCase().includes(k))) || headers[0];
    const nameKey = findKey(['name', 'desc', 'item', 'title', 'product', 'article']);
    const pnKey = findKey(['part', 'pn', 'sku', 'code', 'identity', 'model']);
    const qtyKey = findKey(['qty', 'quantity', 'stock', 'count', 'balance', 'available', 'total']);
    const priceKey = findKey(['price', 'rate', 'cost', 'val', 'amt', 'mrp', 'unit price']);

    return {
      name: item[nameKey] || 'New Item',
      partNumber: item[pnKey] || 'N/A',
      quantity: Number(item[qtyKey] || 0),
      price: Number(item[priceKey] || 0),
      nameKey, pnKey, qtyKey, priceKey
    };
  };

  const addInventoryItem = (item) => {
    const newItem = {
      ...item,
      id: Date.now(),
      status: item.status || 'Verified', // Allow status to be set on add, default to Verified
      createdBy: currentUser ? currentUser.username : 'Unknown'
    };

    const { name, partNumber, quantity } = getDynamicInfo(newItem);

    setInventory(prev => [...prev, newItem]);
    addToHistory('CREATE', name, partNumber, quantity);
  };

  const updateInventoryItem = (updatedItem) => {
    const { name, partNumber, quantity } = getDynamicInfo(updatedItem);
    setInventory(prev => prev.map(item => item.id === updatedItem.id ? updatedItem : item));
    addToHistory('UPDATE', name, partNumber, quantity);
  };

  const deleteInventoryItem = (id) => {
    if (window.confirm('Are you sure you want to delete this item?')) {
      const item = inventory.find(i => i.id === id);
      const { name, partNumber, quantity } = getDynamicInfo(item);
      setInventory(prev => prev.filter(item => item.id !== id));
      addToHistory('DELETE', name, partNumber, quantity);
    }
  };

  // Stock Handlers
  const handleStockIn = (id, quantity) => {
    const item = inventory.find(i => i.id === id);
    if (!item || (item.status && item.status !== 'Verified')) {
      alert('Error: You can only add stock to Verified items.');
      return;
    }

    const { name, partNumber, qtyKey } = getDynamicInfo(item);

    setInventory(prev => prev.map(i => {
      if (i.id === id) {
        return { ...i, [qtyKey]: (Number(i[qtyKey]) || 0) + quantity };
      }
      return i;
    }));
    addToHistory('IN', name, partNumber, quantity);
  };

  const handleStockOut = (id, quantity) => {
    const item = inventory.find(i => i.id === id);
    if (!item || (item.status && item.status !== 'Verified')) {
      alert('Error: You can only dispatch Verified items.');
      return;
    }

    const { name, partNumber, qtyKey } = getDynamicInfo(item);

    setInventory(prev => prev.map(i => {
      if (i.id === id) {
        return { ...i, [qtyKey]: (Number(i[qtyKey]) || 0) - quantity };
      }
      return i;
    }));
    addToHistory('OUT', name, partNumber, quantity);
  };

  // --- Warehouse Handlers ---
  const handleAddUnit = (unit) => {
    if (!unit || typeof unit !== 'object' || !unit.name) return;
    if (!units.find(u => u.name === unit.name)) {
      setUnits(prev => [...prev, { name: unit.name, phone: unit.phone || '' }]);
    }
  };

  const handleDeleteUnit = (unitName) => {
    setUnits(prev => prev.filter(u => u.name !== unitName));
  };

  const handleTransfer = (itemId, sourceLocation, targetLocation, quantity, reference = '', trackingId = '', courierCode = '') => {
    const item = inventory.find(i => i.id === itemId);
    if (!item || (item.status && item.status !== 'Verified')) {
      alert('Error: You can only transfer Verified items.');
      return;
    }

    const { name, partNumber, qtyKey } = getDynamicInfo(item);
    const shipmentId = Date.now();
    const date = new Date().toISOString();

    // 1. Deduct from Source
    if (sourceLocation === 'Main') {
      setInventory(prev => prev.map(i => {
        if (i.id === itemId) return { ...i, [qtyKey]: (Number(i[qtyKey]) || 0) - quantity };
        return i;
      }));
    } else {
      setWarehouseStock(prev => {
        let remainingToDeduct = quantity;
        return prev.map(s => {
          if (s.itemId === itemId && s.location === sourceLocation && remainingToDeduct > 0) {
            const deduct = Math.min(s.quantity, remainingToDeduct);
            remainingToDeduct -= deduct;
            return { ...s, quantity: s.quantity - deduct };
          }
          return s;
        }).filter(s => s.quantity > 0);
      });
    }

    // 2. Add to Target
    if (targetLocation === 'Main') {
      setInventory(prev => prev.map(i => {
        if (i.id === itemId) return { ...i, [qtyKey]: (Number(i[qtyKey]) || 0) + quantity };
        return i;
      }));
    } else {
      const newShipment = {
        id: shipmentId,
        itemId,
        source: sourceLocation,
        location: targetLocation,
        quantity,
        date,
        reference,
        trackingId,
        courierCode,
        status: 'In Transit'
      };
      setWarehouseStock(prev => [...prev, newShipment]);
    }

    addToHistory('TRANSFER', name, partNumber, quantity, `${sourceLocation} -> ${targetLocation} (Ref: ${reference || 'N/A'})`);
  };

  const handleUpdateShipmentStatus = (shipmentId, newStatus) => {
    setWarehouseStock(prev => prev.map(s => s.id === shipmentId ? { ...s, status: newStatus } : s));
  };

  // Helper: Add to History
  const addToHistory = (type, itemName, itemPartNumber, quantity, details = '') => {
    const newEntry = {
      id: Date.now(),
      date: new Date().toISOString(),
      type,
      itemName,
      itemPartNumber,
      quantity,
      details,
      user: currentUser ? currentUser.username : 'Unknown'
    };
    setHistory(prev => [newEntry, ...prev]);
  };

  // Save Tracking Check (for shipment monitoring)
  const saveTrackingCheck = (shipmentId, trackingId, courierCode, status = 'checked') => {
    const now = new Date().toISOString();

    setTrackingHistory(prev => {
      const shipmentHistory = prev[shipmentId] || {
        shipmentId,
        trackingId,
        courierCode,
        firstChecked: now,
        checks: []
      };

      // Add new check
      const newCheck = {
        timestamp: now,
        status,
        checkedBy: currentUser?.username || 'System'
      };

      // Calculate days in transit
      const firstCheckDate = new Date(shipmentHistory.firstChecked);
      const currentDate = new Date();
      const daysInTransit = Math.floor((currentDate - firstCheckDate) / (1000 * 60 * 60 * 24));

      // Determine delay status
      let delayStatus = 'on-time'; // 🟢
      if (daysInTransit >= 7) {
        delayStatus = 'delayed'; // 🔴
      } else if (daysInTransit >= 5) {
        delayStatus = 'at-risk'; // 🟡
      }

      return {
        ...prev,
        [shipmentId]: {
          ...shipmentHistory,
          checks: [...shipmentHistory.checks, newCheck],
          lastChecked: now,
          daysInTransit,
          delayStatus
        }
      };
    });
  };

  // Import Handler (Excel)
  const handleImport = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const items = XLSX.utils.sheet_to_json(sheet);

      if (items.length === 0) {
        alert("No data found in the selected sheet.");
        return;
      }

      const fileHeaders = Object.keys(items[0]);
      setHeaders(fileHeaders);

      const newItems = items.map((item, index) => {
        const newItem = {
          ...item,
          id: Date.now() + index,
          status: item.status || 'Verified',
        };
        const pnKey = fileHeaders.find(h => h.toLowerCase().replace(/[^a-z]/g, '') === 'partnumber' || h.toLowerCase() === 'pn' || h.toLowerCase() === 'sku');
        if (pnKey) {
          newItem[pnKey] = String(item[pnKey]);
        }
        return newItem;
      });

      setInventory(newItems);
      addToHistory('IMPORT', 'Bulk Import', `${newItems.length} items`, newItems.length);
      alert(`Successfully imported ${newItems.length} items with ${fileHeaders.length} columns!`);
    };
    reader.readAsArrayBuffer(file);
  };

  // Export Handler (Multi-sheet)
  const exportToExcel = () => {
    const wb = XLSX.utils.book_new();

    // 1. Inventory Sheet
    const inventoryExport = inventory.map(item => {
      const cleanItem = { ...item };
      delete cleanItem.id;
      delete cleanItem.status;
      return cleanItem;
    });
    const wsInventory = XLSX.utils.json_to_sheet(inventoryExport);
    XLSX.utils.book_append_sheet(wb, wsInventory, "Current Inventory");

    // 2. History Sheet
    const historyExport = history.map(entry => ({
      'Date': new Date(entry.date).toLocaleString(),
      'Type': entry.type,
      'Item': entry.itemName,
      'P/N': entry.itemPartNumber,
      'Quantity': entry.quantity,
      'User': entry.user,
      'Details': entry.details
    }));
    const wsHistory = XLSX.utils.json_to_sheet(historyExport);
    XLSX.utils.book_append_sheet(wb, wsHistory, "Transaction History");

    // 3. Warehouse/Transit Sheet
    const warehouseExport = warehouseStock.map(s => {
      const item = inventory.find(i => i.id === s.itemId) || {};
      return {
        'Date': new Date(s.date).toLocaleString(),
        'Source': s.source,
        'Destination': s.location,
        'Item': item[getDynamicInfo(item).nameKey] || 'Unknown',
        'P/N': item[getDynamicInfo(item).pnKey] || 'N/A',
        'Quantity': s.quantity,
        'Reference': s.reference,
        'Status': s.status
      };
    });
    const wsWarehouse = XLSX.utils.json_to_sheet(warehouseExport);
    XLSX.utils.book_append_sheet(wb, wsWarehouse, "External Stock");

    XLSX.writeFile(wb, `Inventory_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
  };


  const handleClearInventory = () => {
    if (window.confirm("Are you sure you want to clear ALL inventory items and reset structure?")) {
      setInventory([]);
      setHeaders(['Part Number', 'Name', 'Category', 'Quantity', 'Price', 'Status']);
      addToHistory('CLEAR_ALL', 'Inventory', 'Complete inventory reset', 0);
    }
  };

  const activeContent = useMemo(() => {
    switch (activeModule) {
      case 'dashboard': return <Dashboard items={inventory} history={history} warehouseStock={warehouseStock} headers={headers} onUpdateShipment={handleUpdateShipmentStatus} courierApiKey={courierApiKey} trackingHistory={trackingHistory} onSaveTrackingCheck={saveTrackingCheck} />;
      case 'inventory': return (
        <Inventory
          items={inventory}
          onAddItem={addInventoryItem}
          onUpdateItem={updateInventoryItem}
          onDeleteItem={deleteInventoryItem}
          onImport={handleImport}
          onExport={exportToExcel}
          onClearAll={handleClearInventory}
          onAddHeader={handleAddHeader}
          onDeleteHeader={handleDeleteHeader}
          categories={categories}
          setCategories={setCategories}
          measureUnits={measureUnits}
          headers={headers}
          warehouseStock={warehouseStock}
          setActiveModule={setActiveModule}
          setActiveTransferItem={setActiveTransferItem}
          onUpdateShipment={handleUpdateShipmentStatus}
        />
      );
      case 'stock-in': return <StockIn items={inventory} onStockIn={handleStockIn} headers={headers} users={users} currentUser={currentUser} />;
      case 'stock-out': return <StockOut items={inventory} onStockOut={handleStockOut} headers={headers} users={users} currentUser={currentUser} />;
      case 'history': return <History history={history} onExport={exportToExcel} />;
      case 'analytics': return <Analytics items={inventory} headers={headers} />;
      case 'warehouse': return (
        <Warehouse
          items={inventory}
          warehouseItems={warehouseStock}
          units={units}
          users={users}
          onTransfer={handleTransfer}
          onAddUnit={handleAddUnit}
          headers={headers}
          onUpdateShipment={handleUpdateShipmentStatus}
          courierApiKey={courierApiKey}
          activeTransferItem={activeTransferItem}
          setActiveTransferItem={setActiveTransferItem}
        />
      );
      case 'approvals': return (
        <Approvals
          items={inventory}
          onApprove={handleApprove}
          onReject={handleReject}
          currentUser={currentUser}
          headers={headers}
          users={users}
        />
      );
      case 'settings': return (
        <Settings
          users={users}
          onAddUser={handleAddUser}
          onDeleteUser={handleDeleteUser}
          onClearData={handleClearData}
          units={units}
          onAddUnit={handleAddUnit}
          onDeleteUnit={handleDeleteUnit}
          courierApiKey={courierApiKey}
          onUpdateApiKey={setCourierApiKey}
          vendors={vendors}
          onSaveVendors={setVendors}
          companyProfile={companyProfile}
          onSaveCompanyProfile={setCompanyProfile}
          measureUnits={measureUnits}
          onSaveMeasureUnits={setMeasureUnits}
        />
      );
      case 'purchase-orders': return (
        <PurchaseOrder
          items={inventory}
          vendors={vendors}
          companyProfile={companyProfile}
          purchaseOrders={purchaseOrders}
          onSavePurchaseOrders={setPurchaseOrders}
          onStockIn={handleStockIn}
        />
      );
      default: return null;
    }
  }, [
    activeModule, inventory, history, warehouseStock, headers,
    categories, measureUnits, users, currentUser, activeTransferItem,
    courierApiKey, trackingHistory, units, vendors, purchaseOrders, companyProfile
  ]);

  return (
    <div className="flex bg-slate-100 min-h-screen font-sans selection:bg-blue-100 selection:text-blue-700">
      {!isAuthenticated ? (
        <div className="w-full h-screen overflow-auto">
          <Login onLogin={handleLogin} users={users} />
        </div>
      ) : (
        <>
          <Sidebar
            activeModule={activeModule}
            setActiveModule={setActiveModule}
            onLogout={handleLogout}
            isOpen={sidebarOpen}
            setIsOpen={setSidebarOpen}
            role={currentUser?.role}
            className="sidebar-transition"
          />
          <main className={`flex-1 main-content-transition ${sidebarOpen ? 'pl-64' : 'pl-20'} relative flex flex-col min-h-screen`}>
            <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shadow-sm z-20 sticky top-0 no-print">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <Menu size={24} />
              </button>

              <div className="flex items-center gap-4 ml-auto">
                <div className={`hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border ${backendConnected ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                  <div className={`w-2 h-2 rounded-full ${backendConnected ? 'bg-emerald-500' : 'bg-amber-500'}`}></div>
                  {backendConnected ? 'DATABASE CONNECTED' : 'OFFLINE MODE'}
                </div>

                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-2 px-4 py-2 text-slate-600 hover:bg-slate-50 rounded-lg transition-colors border border-slate-200"
                >
                  <FileDown size={18} />
                  <span className="text-sm font-bold">Print Report</span>
                </button>
                <div className="text-right hidden sm:block border-l pl-4">
                  <p className="text-sm font-medium text-slate-800">{currentUser?.username || 'Admin'}</p>
                  <p className="text-xs text-slate-500">{currentUser?.role || 'Administrator'}</p>
                </div>
                <div className="w-10 h-10 bg-blue-600 rounded-full text-white flex items-center justify-center font-bold shadow-md">
                  {(currentUser?.username || 'A').charAt(0).toUpperCase()}
                </div>
              </div>
            </header>

            <div className="flex-1 overflow-auto bg-slate-50/50 custom-scrollbar">
              {activeContent}
            </div>
          </main>
        </>
      )}
    </div>
  );
}

export default App;
