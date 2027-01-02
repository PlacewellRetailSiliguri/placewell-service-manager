// Demo mode (no Sheet connected)
'use strict';
/* =====================================================================
   DEMO MODE (no Google Sheet connected: nothing is saved)
   ===================================================================== */
function demoData() {
  jobs = [
    { Store: 'Hill Cart Road', JobID: 'PW-0005', Date: dAgo(1), DueDate: dAgo(-2), Customer: 'Demo Customer E', Phone: '9800000005', Address: '', Product: 'HP Printer', Brand: 'HP LaserJet', Serial: 'VNB2290', Problem: 'Paper tray error', Technician: '', FinalAmount: '', Payment: 'Due', Status: 'Pending', DeliveryDate: '', ChallanNo: 'PW-0005', Remarks: '' },
    { Store: 'City Centre', JobID: 'PW-0004', Date: dAgo(3), DueDate: dAgo(1), Customer: 'Demo Customer D', Phone: '9800000004', Address: '', Product: 'Canon Printer', Brand: 'Canon LBP2900B', Serial: '', Problem: 'Printing issue', Technician: 'Rohan', FinalAmount: '', Payment: 'Due', Status: 'In Progress', DeliveryDate: '', ChallanNo: 'PW-0004', Remarks: 'Overdue example' },
    { Store: 'Hill Cart Road', JobID: 'PW-0003', Date: dAgo(4), DueDate: dAgo(-1), Customer: 'Demo Customer C', Phone: '9800000003', Address: '', Product: 'Lenovo Laptop', Brand: 'Lenovo IdeaPad', Serial: 'MP2X44', Problem: 'Slow, auto shutdown', Technician: 'Rohan', FinalAmount: '', Payment: 'Due', Status: 'In Progress', DeliveryDate: '', ChallanNo: 'PW-0003', Remarks: '' },
    { Store: 'City Centre', JobID: 'PW-0002', Date: dAgo(6), DueDate: dAgo(2), Customer: 'Demo Customer B', Phone: '9800000002', Address: '', Product: 'Acer Desktop', Brand: 'Acer', Serial: '', Problem: 'Format required', Technician: 'Rohan', FinalAmount: '1400', Antivirus: '50', AMC: '100', Payment: 'Paid', Status: 'Delivered', DeliveryDate: dAgo(2), ChallanNo: 'PW-0002', Remarks: '' }
  ];
  challans = [{ Store: 'City Centre', ChallanID: 'PW-C-0001', Date: dAgo(6), Customer: 'Demo Customer B', Phone: '9800000002', Address: '', Product: 'Acer Desktop', Brand: 'Acer', Serial: '', CallType: 'Regular Sales', Problem: 'Format required', ServiceType: 'Repair', JobNo: 'PW-0002', Advance: '500' }];
  buybacks = [
    { Store: 'Hill Cart Road', BuyBackID: 'PW-B-0002', Date: dAgo(3), Category: 'Laptop', SellerName: 'Demo Seller', SellerPhone: '9800000011', SellerIDType: 'PAN', SellerIDNo: 'ABCDE1234F', Brand: 'Dell', Model: 'Inspiron 3511', IDType: 'Serial', Serial: 'DL3511X9', Processor: 'Intel i5-1135G7', RAM: '8 GB', Storage: '512 GB SSD', Screen: '15.6 inch FHD', Graphics: 'Intel Iris Xe', OS: 'Windows 11', Condition: 'Good', Accessories: 'Charger', Notes: '', PricePaid: '21000', PayMode: 'Cash', AskingPrice: '26500', Status: 'In Stock', SoldDate: '', BuyerName: '', BuyerPhone: '', SalePrice: '', SaleWarranty: '', UseStatus: 'Assigned', AssignedTo: 'Ravi (Accounts)' },
    { Store: 'City Centre', BuyBackID: 'PW-B-0001', Date: dAgo(9), Category: 'Mobile', SellerName: 'Demo Seller Two', SellerPhone: '9800000012', SellerIDType: 'Aadhaar', SellerIDNo: '1234', Brand: 'Samsung', Model: 'Galaxy A52', IDType: 'IMEI', Serial: '', Processor: 'Snapdragon 720G', RAM: '6 GB', Storage: '128 GB', Screen: '', Graphics: '', OS: '', Condition: 'Fair', Accessories: 'Box', Notes: 'Small scratch on back', PricePaid: '9000', PayMode: 'UPI', AskingPrice: '11500', Status: 'Sold', SoldDate: dAgo(2), BuyerName: 'Demo Buyer', BuyerPhone: '', SalePrice: '11000', SaleWarranty: '1 month shop warranty' }
  ];
  assets = [
    { Store: 'Hill Cart Road', AssetID: 'PW-A-0002', Category: 'Desktop', Name: 'Billing PC', Brand: 'Dell', Serial: 'DLB4421', AssignedTo: 'Front desk', Location: 'Billing counter', Processor: 'Intel i5', RAM: '8 GB', Storage: '256 GB SSD', OS: 'Windows 11', PurchaseDate: dAgo(400), Cost: '32000', WarrantyUntil: fmt(new Date(Date.now() + 30 * 86400000)), Status: 'In use', Notes: '' },
    { Store: 'City Centre', AssetID: 'PW-A-0001', Category: 'Printer', Name: 'LaserJet 1020', Brand: 'HP', Serial: 'VND3K01', AssignedTo: 'Accounts', Location: 'Back office', Processor: '', RAM: '', Storage: '', OS: '', PurchaseDate: dAgo(900), Cost: '9500', WarrantyUntil: dAgo(100), Status: 'Under repair', Notes: 'Paper jam' }
  ];
  vendors = [{ Store: 'Hill Cart Road', VendorJobID: 'PW-V-0001', JobNo: 'PW-0003', SentDate: dAgo(2), Customer: 'Demo Customer C', Product: 'Lenovo Laptop', Brand: 'Lenovo IdeaPad', Serial: 'MP2X44', Problem: 'Slow, auto shutdown', VendorName: 'Demo Vendor', VendorContact: '9800000100', ReceiptNo: 'DV-12', ExpectedReturn: dAgo(-3), ActualReturn: '', WorkDone: '', VendorCharge: '', Status: 'At Vendor' }];
}
function demoAdd(type, data) {
  var cfg = { jobs: ['PW-', 4], challans: ['PW-C-', 4], vendors: ['PW-V-', 4], buybacks: ['PW-B-', 4], assets: ['PW-A-', 4] }[type];
  demoSeq[type]++;
  var n = String(demoSeq[type]); while (n.length < cfg[1]) n = '0' + n;
  var rec = Object.assign({}, data); delete rec.ForceShared; delete rec.Photos;
  rec[idCol(type)] = cfg[0] + n;
  if (type === 'jobs') { rec.ChallanNo = rec.JobID; rec.Status = 'Pending'; rec.Payment = 'Due'; rec.FinalAmount = ''; rec.DeliveryDate = ''; rec.Date = rec.Date || td(); }
  if (type === 'challans') rec.Date = rec.Date || td();
  if (type === 'buybacks') { rec.Status = 'In Stock'; rec.SoldDate = ''; rec.BuyerName = ''; rec.BuyerPhone = ''; rec.SalePrice = ''; rec.SaleWarranty = ''; rec.Date = rec.Date || td(); }
  if (type === 'assets') { rec.Status = rec.Status || 'In use'; }
  if (type === 'vendors') { rec.Status = 'At Vendor'; rec.ActualReturn = ''; rec.WorkDone = ''; rec.VendorCharge = ''; rec.SentDate = rec.SentDate || td(); }
  Object.keys(rec).forEach(function (k) { if (/Date$|^Expected|^Actual/.test(k) && /^\d{4}-/.test(rec[k])) { rec[k] = fmt(new Date(rec[k] + 'T00:00:00')); } rec[k] = String(rec[k]); });
  return rec;
}
function demoUpd(type, id, data) {
  var rec = byId(listFor(type), idCol(type), id);
  Object.keys(data).forEach(function (k) { if (k === 'ForceShared') return; var v = String(data[k]); if (/^\d{4}-\d{2}-\d{2}$/.test(v)) v = fmt(new Date(v + 'T00:00:00')); rec[k] = v; });
  if (type === 'jobs' && data.Status === 'Delivered' && !rec.DeliveryDate) rec.DeliveryDate = td();
  if (type === 'jobs' && rec.Outcome === 'Unrepaired') rec.FinalAmount = ''; else if (type === 'jobs' && 'Outcome' in data) rec.ServiceCharge = '';
  if (type === 'jobs' && ['FinalAmount', 'PaymentMode', 'Antivirus', 'AMC', 'Outcome', 'ServiceCharge'].some(function (k) { return k in data; })) rec.GST = String(gstOn(subTotal(rec), rec.PaymentMode) || '');
  if (type === 'vendors' && data.Status === 'Received Back' && !rec.ActualReturn) rec.ActualReturn = td();
  return rec;
}
