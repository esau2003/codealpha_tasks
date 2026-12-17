-- Demo data. Logins: admin@shop.test / Admin@12345 ; customer@shop.test / Customer@12345
USE codealpha_store;

INSERT INTO users (name,email,password_hash,phone,address,role) VALUES
('Store Admin','admin@shop.test','$2b$10$Nn3ml5va8dzHiD6cxKvA0unzG.QKuzCe6EL976vOlx3A45a2eQV7C','0700000000','Kampala, Uganda','admin'),
('Grace Nakato','customer@shop.test','$2b$10$QQ3hvDwTCBYmE.mDX7ie5.k.OdRoW5nyCa6eYNMAYB2cHPTCdpYFG','0772123456','Plot 12, Ntinda Road, Kampala','customer');

INSERT INTO categories (id,name,slug,description) VALUES
(1,'Electronics','electronics','Phones, audio and everyday tech'),
(2,'Home & Kitchen','home-kitchen','Cookware and household essentials'),
(3,'Fashion','fashion','Clothing, bags and footwear'),
(4,'Uganda Made','uganda-made','Coffee, crafts and local favourites');

INSERT INTO products (category_id,name,description,price,stock,image_url,is_available,is_featured) VALUES
(1,'Wireless Bluetooth Headphones','Over-ear headphones with 30-hour battery life, soft ear cushions and a built-in microphone for calls.',185000,25,'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=85',1,1),
(1,'10,000mAh Power Bank','Slim dual-port power bank with fast charging. Keeps your phone going through load-shedding.',65000,60,'https://images.unsplash.com/photo-1587033411391-5d9e51cce126?auto=format&fit=crop&w=900&q=85',1,0),
(1,'Smart Watch Fitness Tracker','Heart-rate, step and sleep tracking with a bright touch display and 7-day battery.',210000,15,'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=85',1,1),
(1,'Portable Bluetooth Speaker','Water-resistant speaker with deep bass and 12 hours of playtime. Ideal for outdoors.',120000,30,'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=900&q=85',1,0),
(2,'Non-Stick Cookware Set (5 Piece)','Five-piece non-stick set with heat-resistant handles. Suitable for gas and electric cookers.',240000,12,'https://images.unsplash.com/photo-1584990347449-a85f3a0e6f5a?auto=format&fit=crop&w=900&q=85',1,1),
(2,'Electric Kettle 1.8L','Stainless steel kettle with auto shut-off and boil-dry protection.',75000,40,'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=900&q=85',1,0),
(2,'Cotton Bed Sheet Set (Queen)','Soft breathable cotton sheet set with fitted sheet, flat sheet and two pillowcases.',98000,20,'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=85',1,0),
(2,'Insulated Water Bottle 750ml','Double-wall stainless steel bottle that keeps drinks cold for 24 hours or hot for 12.',45000,80,'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=900&q=85',1,0),
(3,'Classic Canvas Backpack','Durable canvas backpack with padded laptop sleeve and water-resistant base.',89000,35,'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=85',1,1),
(3,'Men''s Running Sneakers','Lightweight cushioned sneakers with breathable mesh upper and grippy sole.',155000,18,'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85',1,0),
(3,'Kitenge Print Wrap Dress','Tailored wrap dress in vibrant African print cotton. One size fits most.',130000,14,'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=900&q=85',1,1),
(3,'Leather Belt','Genuine leather belt with brushed metal buckle. Currently out of stock.',55000,0,'https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=900&q=85',1,0),
(4,'Ugandan Arabica Coffee 500g','Medium-roast whole beans from the Mount Elgon highlands, with notes of chocolate and citrus.',32000,100,'https://images.unsplash.com/photo-1447933601403-0c6688de566e?auto=format&fit=crop&w=900&q=85',1,1),
(4,'Handwoven Raffia Basket','Colourful handwoven basket made by women artisans. Great for storage or decoration.',48000,22,'https://images.unsplash.com/photo-1595853035070-59a39fe84de3?auto=format&fit=crop&w=900&q=85',1,0),
(4,'Pure Honey 1kg','Raw unprocessed honey from western Uganda, sold in a reusable glass jar.',38000,50,'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=900&q=85',1,0),
(4,'Bark Cloth Cushion Cover','Cushion cover made from traditional Ugandan bark cloth with an earthy natural texture.',42000,28,'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=900&q=85',1,0);
