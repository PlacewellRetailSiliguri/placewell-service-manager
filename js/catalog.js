// Product, brand and parts lists
'use strict';
/* ---- product lists. Add names here; anything else can be typed through "Other". ---- */
var STUCK_DAYS = 7, REMIND_EVERY = 7, SCRAP_DAYS = 25;
var GST_RATE = 0.18;               // added to online payments only. Must match GST_RATE in Code.gs.
var DESKTOP = 'Desktop / All in One';
var AUDIO = 'Speaker / Headphone', CCTV = 'CCTV / DVR', NET = 'Router / Wi-Fi';
var PRODUCTS = ['Laptop', DESKTOP, 'Mobile', 'Printer', 'DSLR', 'PS5', 'PS5 Controller', AUDIO, CCTV, NET];
var BACKEND_V128 = true;   // true once the v12.8 backend (Outcome + ServiceCharge columns) is deployed
var ADDONS = [['Antivirus', 50], ['AMC', 100]];   // optional add-ons, price in Rs.
var PAY_MODES = ['Cash', 'UPI', 'Credit Card', 'Debit Card'];
var LAPTOP_BRANDS = ['HP', 'Dell', 'Lenovo', 'Asus', 'Acer', 'Apple', 'MSI', 'Samsung', 'Microsoft', 'LG', 'Xiaomi', 'Infinix', 'Honor', 'Dynabook / Toshiba', 'Sony VAIO', 'Gigabyte', 'Razer', 'Alienware', 'Fujitsu', 'Avita', 'Chuwi'];
var MOBILE_BRANDS = ['Apple', 'Samsung', 'Xiaomi', 'Redmi', 'POCO', 'Vivo', 'iQOO', 'Oppo', 'Realme', 'OnePlus', 'Motorola', 'Google', 'Nothing', 'Nokia', 'Infinix', 'Tecno', 'Itel', 'Lava', 'Micromax', 'Honor', 'Huawei', 'Asus', 'Sony', 'LG'];
var BRANDS = {
  'Laptop': LAPTOP_BRANDS,
  'Desktop / All in One': ['Assembled', 'HP', 'Dell', 'Lenovo', 'Acer', 'Asus', 'Apple', 'MSI'],
  'Mobile': MOBILE_BRANDS,
  'Printer': ['HP', 'Canon', 'Epson', 'Brother', 'Samsung', 'Ricoh', 'Pantum', 'Kyocera', 'Xerox'],
  'DSLR': ['Canon', 'Nikon', 'Sony', 'Fujifilm', 'Panasonic', 'Pentax'],
  'PS5': ['Sony'],
  'PS5 Controller': ['Sony'],
  'Speaker / Headphone': ['JBL', 'boAt', 'Philips', 'Sony', 'Bose', 'Boult', 'Zebronics'],
  'CCTV / DVR': ['CP Plus', 'Zebronics', 'Hikvision', 'Dahua', 'TP-Link'],
  'Router / Wi-Fi': ['TP-Link', 'D-Link', 'Netgear', 'Tenda']
};
var SEED_MODELS = { 'PS5': ['PS5 Disc', 'PS5 Digital', 'PS5 Slim', 'PS5 Pro'], 'PS5 Controller': ['DualSense', 'DualSense Edge'] };
var PART_LISTS = {
  'Laptop': ['Screen', 'Keyboard', 'Touchpad', 'Battery', 'Charger / adapter', 'SSD / HDD', 'RAM', 'Motherboard', 'Ports', 'Wi-Fi', 'Speakers', 'Camera', 'Hinges / body', 'Cooling fan'],
  'Desktop / All in One': ['Cabinet', 'Screen (All in One)', 'Power supply / adapter', 'Motherboard', 'Processor', 'RAM', 'SSD / HDD', 'Graphics card', 'Cooling fan', 'Speakers', 'Camera', 'Wi-Fi', 'Ports'],
  'Mobile': ['Display', 'Touch', 'Battery', 'Charging port', 'Front camera', 'Rear camera', 'Speaker', 'Microphone', 'Buttons', 'SIM / network', 'Wi-Fi / Bluetooth', 'Back panel'],
  'Printer': ['Print head', 'Cartridge / toner', 'Paper feed rollers', 'Scanner', 'Power supply', 'Logic board', 'USB / Wi-Fi', 'Display / buttons', 'Body'],
  'DSLR': ['Lens', 'Lens mount', 'Shutter', 'Image sensor', 'LCD screen', 'Viewfinder', 'Battery', 'Charger', 'Memory card slot', 'Buttons / dials', 'Flash', 'Body'],
  'PS5': ['HDMI port', 'USB ports', 'Disc drive', 'Power supply', 'Cooling fan', 'Storage', 'Body'],
  'PS5 Controller': ['Left stick', 'Right stick', 'Buttons', 'Triggers', 'Charging port', 'Battery', 'Vibration', 'Touchpad'],
  'Speaker / Headphone': ['Driver / speaker', 'Battery', 'Charging port', 'Power button', 'Bluetooth / pairing', 'Microphone', 'Ear cushion / pad', 'Cable / jack', 'Body'],
  'CCTV / DVR': ['Camera', 'DVR / NVR', 'Hard disk', 'Power adapter', 'Cable / BNC', 'Network / LAN', 'Lens', 'IR / night vision', 'Body'],
  'Router / Wi-Fi': ['Router', 'Wi-Fi extender', 'Power adapter', 'Antenna', 'LAN / WAN ports', 'Wi-Fi not working', 'Reset / firmware', 'Body']
};
var PART_STATES = ['Not checked', 'OK', 'Faulty', 'Replaced', 'Missing'];
var AUTO_MSG = '\n\nThis is a computer-generated message.';
var NO_SHEET_RULE = 'No Job Sheet, No Return: please bring your original job sheet to collect the item.';
