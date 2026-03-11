# EF-VMS User Manual
## Enterprise Facility - Vendor Management System

**Version 1.0**

---

## Table of Contents

1. [Introduction](#introduction)
2. [Getting Started](#getting-started)
3. [Dashboard](#dashboard)
4. [Inventory Management](#inventory-management)
5. [Stock In](#stock-in)
6. [Stock Out](#stock-out)
7. [Transaction History](#transaction-history)
8. [Analytics](#analytics)
9. [Warehouse & Transfers](#warehouse--transfers)
10. [QA & R&D Approvals](#qa--rd-approvals)
11. [Purchase Orders](#purchase-orders)
12. [Settings & Administration](#settings--administration)
13. [Keyboard Shortcuts](#keyboard-shortcuts)

---

## Introduction

**EF-VMS (Enterprise Facility - Vendor Management System)** is a comprehensive inventory management application designed for manufacturing and warehousing operations. It provides tools for tracking inventory, managing stock movements, handling inter-unit transfers, generating purchase orders, and maintaining quality control workflows.

### Key Features
- Real-time inventory tracking with dynamic columns
- QR code generation and scanning for quick item identification
- Multi-unit warehouse management with transfer tracking
- External shipment tracking via courier API integration
- QA/R&D approval workflows
- Purchase order generation with PDF export
- Visual analytics and AI-powered stock predictions
- WhatsApp notification integration
- Excel import/export functionality

---

## Getting Started

### User Authentication
Upon launching EF-VMS, users must log in with their credentials. The system supports five user roles:

| Role | Permissions |
|------|-------------|
| **Admin** | Full access to all features including user management and system settings |
| **Editor** | Can add, edit, and delete inventory items; perform stock operations |
| **Viewer** | Read-only access to view inventory and reports |
| **QA Specialist** | Can approve/reject items at the QA stage |
| **R&D Engineer** | Can approve/reject items at the R&D verification stage |

### Navigation
The main sidebar provides access to all modules:
- 📊 **Dashboard** - Overview and statistics
- 📦 **Inventory** - Item management
- ➕ **Stock In** - Add stock to inventory
- ➖ **Stock Out** - Remove stock from inventory
- 📜 **History** - Transaction audit trail
- 📈 **Analytics** - Visual reports
- 🏭 **Warehouse** - Inter-unit transfers
- ✅ **Approvals** - QA/R&D verification
- 🛒 **Purchase Orders** - Procurement management
- ⚙️ **Settings** - System configuration

---

## Dashboard

The Dashboard provides a comprehensive overview of your inventory status.

### Statistics Cards
| Card | Description |
|------|-------------|
| **Total Items** | Number of unique SKUs in inventory |
| **Total Stock Qty** | Sum of all item quantities |
| **Total Asset Value** | Calculated value of entire inventory (price × quantity) |
| **Low Stock Alerts** | Count of items below the threshold (default: 10 units) |

### Monthly Inventory Flow Chart
A bar chart displays Stock In (green) vs Stock Out (red) volumes for the past 6 months, helping identify trends in inventory movement.

### AI Smart Advisor
The predictive stock advisor analyzes historical data to provide:
- **Burn Rate**: Average daily consumption per item
- **Days of Stock Remaining**: Projected stock lifespan
- **Reorder Recommendations**: Items needing attention

### Quick Shipment Tracking
Track external shipments directly from the dashboard:
1. Click **"In Transit"** to view active shipments
2. Enter a tracking number in the Quick Track tool
3. Select the courier service
4. Click **Track** to fetch real-time status

---

## Inventory Management

The Inventory module is the core of EF-VMS, allowing full CRUD operations on inventory items.

### Viewing Inventory
- **Search**: Use the search bar to filter items by name, part number, or any column value
- **Category Filter**: Filter by category using the dropdown menu
- **Columns**: Click the column icon to show/hide or reorder columns

### Adding a New Item
1. Click **+ Add Item** button (or press `Ctrl+N`)
2. Fill in the item details:
   - **Name**: Item description
   - **Part Number/SKU**: Unique identifier (required)
   - **Quantity**: Initial stock level
   - **Price**: Unit cost
   - **Category**: Select or create a category
   - **Additional Fields**: Any custom columns you've defined
3. Click **Save**

### Editing an Item
1. Click the **Edit** (pencil) icon on an item row
2. Modify the desired fields
3. Click **Save**

### Deleting an Item
1. Click the **Delete** (trash) icon on an item row
2. Confirm deletion in the dialog

### Managing Categories
1. Click the **Categories** button in the toolbar
2. Add new categories or delete existing ones
3. Categories help organize and filter inventory

### Managing Columns (Dynamic Headers)
1. Click the **Columns** icon
2. Add new custom columns (e.g., "Shelf Location", "Supplier")
3. Delete unused columns
4. Reorder columns by drag-and-drop

### QR Code Generation
1. Click the **QR** icon on any item row
2. A QR code containing the Part Number is generated
3. Print the QR code for labeling
4. Use this QR code with Stock In/Out scanning features

### Import from Excel
1. Click **Import** button (or press `Ctrl+I`)
2. Select an Excel file (.xlsx, .xls)
3. The system maps columns automatically
4. Review and confirm the import

### Export to Excel
1. Click **Export** button
2. A complete inventory spreadsheet is downloaded

---

## Stock In

The Stock In module handles receiving stock into inventory.

### Standard Stock In
1. Navigate to **Stock In**
2. **Search or scan** to select an item
3. Enter the **Quantity** to add
4. Click **+ Stock In** to confirm
5. The transaction is logged in History

### QR Code Scanning
1. Click the **Scan QR** button
2. Allow camera access if prompted
3. Point the camera at an item's QR code
4. The item is automatically selected
5. Enter quantity and confirm

### WhatsApp Notification
After a successful stock-in:
1. Click **Notify Admin via WhatsApp**
2. A pre-formatted message opens in WhatsApp
3. Send to notify designated recipients

---

## Stock Out

The Stock Out module manages dispatching items from inventory.

### Standard Stock Out
1. Navigate to **Stock Out**
2. **Search or scan** to select an item
3. Enter the **Quantity** to remove
4. The system validates against available stock
5. Click **- Stock Out** to confirm

### Stock Validation
- You cannot remove more than the available quantity
- An error message displays if the requested quantity exceeds stock

### QR Code Scanning
Same process as Stock In - scan an item's QR code for quick selection.

### WhatsApp Notification
After a successful stock-out:
1. Click **Notify Admin via WhatsApp**
2. A message with item details and quantity opens
3. Send to keep stakeholders informed

---

## Transaction History

The History module provides a complete audit trail of all inventory movements.

### Transaction Types
| Type | Description | Color |
|------|-------------|-------|
| **IN** | Stock received | Green |
| **OUT** | Stock dispatched | Red |
| **IMPORT** | Bulk import from Excel | Green |
| **TRANSFER** | Inter-unit movement | Blue |
| **CREATE** | New item added | Green |
| **DELETE** | Item removed | Red |

### Columns Displayed
- **Date/Time**: Transaction timestamp
- **User**: Who performed the action
- **Type**: Transaction category
- **Item Name**: Affected item
- **Part Number**: Item SKU
- **Qty**: Quantity changed (+/-)
- **Details**: Additional notes

### Features
- **Search**: Filter by item name, part number, type, or details
- **Sort**: Transactions sorted by date (newest first)
- **Export**: Export complete history to Excel

---

## Analytics

The Analytics module provides visual insights into inventory data.

### Stock Value by Category (Pie Chart)
Displays the distribution of inventory value across categories. Hover for exact dollar amounts.

### Critical Low Stock Items (Bar Chart)
Shows the 5 items with the lowest stock quantities, highlighting items needing immediate attention.

### Summary Metrics
- **Total Categories**: Number of product categories
- **Inventory Valuation**: Total value of all inventory
- **Healthy Stock Items**: Count of items with quantity ≥ 10

---

## Warehouse & Transfers

The Warehouse module manages stock movements between different locations.

### Units
Units represent physical locations:
- **Main Inventory**: The central warehouse
- **Manufacturing Units**: External facilities (configured in Settings)

### Creating a Transfer
1. Navigate to **Warehouse**
2. Select **Source Unit** (where stock is coming from)
3. Select **Destination Unit** (where stock is going)
4. Search and select the **Component/Item**
5. Enter **Quantity** to transfer
6. *(Optional)* Add **Tracking Number** and select **Courier**
7. Click **Transfer Stock**

### Transfer Status
- **Pending**: Awaiting receipt confirmation
- **Completed**: Transfer received and confirmed

### Receiving a Transfer
1. Find the transfer in the Warehouse Ledger
2. Click **Receive** button
3. Stock is added to destination inventory
4. Status changes to Completed

### Shipment Tracking
For transfers with tracking numbers:
1. Click **Track** button on a shipment
2. Real-time status is fetched from the courier API
3. Latest tracking events are displayed

### WhatsApp Notifications
- **Dispatch Notification**: Notify recipient when shipping
- **Arrival Notification**: Confirm delivery with sender

---

## QA & R&D Approvals

The Approvals module ensures quality control before items enter active inventory.

### Approval Workflow
```
New Item → Pending QA → QA Passed → Pending R&D → Verified → Active
                ↓              ↓
            Rejected       Rejected
```

### Approval Stages
| Stage | Required Role | Actions |
|-------|--------------|---------|
| **Pending QA** | QA Specialist or Admin | QA Pass / Reject |
| **Pending R&D** | R&D Engineer or Admin | R&D Pass / Reject |
| **Verified** | - | Item is active |
| **Rejected** | - | Item flagged for review |

### Performing Approvals
1. Navigate to **Approvals**
2. Review pending items
3. Click **QA Pass** or **Reject** (if QA Specialist/Admin)
4. For items at R&D stage, click **R&D Pass** or **Reject**
5. WhatsApp notifications can be sent automatically

---

## Purchase Orders

The Purchase Orders module handles procurement from vendors.

### Purchase Order List View
Displays all POs with:
- Order ID and date
- Vendor information
- Total value
- Status (Issued/Completed)

### Quick Stats
- **Total Orders**: All-time PO count
- **Pending Goods**: Orders awaiting receipt
- **Fulfilled**: Completed orders
- **Procurement Value**: Total spend

### Creating a Purchase Order
1. Click **+ NEW PO**
2. Select a **Vendor** from the dropdown
3. Set the **Order Date**
4. **Add Items**:
   - Search existing inventory items, or
   - Click **Add Custom Item** for non-inventory items
5. For each item, set:
   - Description
   - Quantity
   - Unit (pcs, kg, etc.)
   - Price per unit
6. Configure **Tax %**, **Discount %**, and **Shipping**
7. Add **Notes** (terms, instructions)
8. Click **🚀 GENERATE ORDER**

### Managing Orders
| Action | Description |
|--------|-------------|
| **Download PDF** | Generate professional PDF for vendor |
| **Mark Received** | Updates status and adds items to inventory |
| **Filter** | Filter by status (All/Issued/Completed) |
| **Search** | Find orders by ID or vendor name |

---

## Settings & Administration

The Settings module provides administrative controls.

### User Management
*(Admin only)*
1. Go to **Settings > Users**
2. **Add User**: Enter username, password, role, and phone
3. **Delete User**: Remove a user account
4. Users can only be managed by Administrators

### Manufacturing Units
1. Go to **Settings > Manufacturing Units**
2. **Add Unit**: Enter unit name and location
3. **Delete Unit**: Remove a unit
4. Units appear in Warehouse transfer options

### Courier API Configuration
1. Go to **Settings > Courier API Key**
2. Enter your **TrackingMore API Key**
3. Click **Save API Key**
4. This enables shipment tracking in Warehouse

### Vendor Database
1. Go to **Settings > Vendor Database**
2. **Add Vendor**: Enter name, address, phone, email, GSTIN
3. **Delete Vendor**: Remove from database
4. Vendors appear in Purchase Order creation

### Company Profile
1. Go to **Settings > Company Profile**
2. Enter company details:
   - Company Name
   - Address
   - Phone & Email
   - GSTIN
3. Click **Save Profile**
4. This information appears on Purchase Order PDFs

### Units of Measure (UOM)
1. Go to **Settings > Units of Measure**
2. Add custom units (e.g., "kg", "liters", "boxes")
3. UOMs are available when creating items

### Database Management
- **View Stats**: See counts for all data tables
- **Backup Data**: Export current database
- **Reset Database**: *(Danger)* Clear all data

---

## Keyboard Shortcuts

| Shortcut | Action | Module |
|----------|--------|--------|
| `Ctrl+N` | Add New Item | Inventory |
| `Ctrl+I` | Import from Excel | Inventory |
| `Esc` | Close Modal | All |

---

## Data Storage

EF-VMS uses a cloud-based **MongoDB Atlas** database to store all your information securely.

### What this means for you:
- **Cloud Sync**: Your data is automatically saved to the cloud every time you make a change (add item, update stock, etc.).
- **No "Save" Button**: You don't need to manually save the database file.
- **Verification**: You can verify your data is safe by asking your administrator to run the `check_inventory.js` script on the server.

---

## Support

For technical support or feature requests, contact your system administrator.

---

*© 2024 EF-VMS. All rights reserved.*
