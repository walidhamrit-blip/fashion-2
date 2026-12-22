-- Starting content: the catalogue shown on the original site and Libyan cities.
-- The delivery fees are EXAMPLES: set the real ones in /admin › Delivery.

INSERT INTO products
  (id, category, name_en, name_ar, desc_en, desc_ar, price_cents, sizes, tag, image_front, image_detail, position)
VALUES
  ('wool-coat', 'Outerwear', 'Structured Wool Coat', 'معطف صوف مهيكل',
   'Double-faced virgin merino, sculpted shoulder.', 'ميرينو بكر مزدوج الوجه وكتف منحوت.',
   189000, '["XS","S","M","L"]', 'Icon',
   'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?q=80&w=900&auto=format&fit=crop',
   '/images/wool-coat-detail.webp', 1),
  ('leather-tote', 'Leather', 'Sculpted Leather Tote', 'حقيبة جلدية منحوتة',
   'Vegetable-tanned, hand-moulded in Porto.', 'دباغة نباتية وتشكيل يدوي في بورتو.',
   145000, '[]', 'New',
   'https://images.unsplash.com/photo-1584917865442-de89df76afd3?q=80&w=900&auto=format&fit=crop',
   'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?q=80&w=900&auto=format&fit=crop', 2),
  ('cashmere-turtle', 'Knitwear', 'Brushed Cashmere Turtleneck', 'كنزة كشمير برقبة عالية',
   '7-gauge brushed cashmere, seamless knit.', 'كشمير ممشّط قياس 7، محبوك بلا درزات.',
   62000, '["XS","S","M","L"]', NULL,
   'https://images.unsplash.com/photo-1576566588028-4147f3842f27?q=80&w=900&auto=format&fit=crop',
   'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?q=80&w=900&auto=format&fit=crop', 3),
  ('double-trench', 'Outerwear', 'Double-Face Trench', 'ترنش مزدوج الوجه',
   'Bonded cotton-gabardine, raw-edge finish.', 'غبردين قطني مدمج الطبقات بحواف خام.',
   164000, '["XS","S","M","L"]', 'AW26',
   '/images/look-trench.webp',
   'https://images.unsplash.com/photo-1445205170230-053b83016050?q=80&w=900&auto=format&fit=crop', 4),
  ('silk-shirt', 'Knitwear', 'Raw Silk-Knit Shirt', 'قميص حرير خام محبوك',
   'Slubbed raw silk, mother-of-pearl buttons.', 'حرير خام معقّد وأزرار من عِرق اللؤلؤ.',
   48000, '["XS","S","M","L"]', NULL,
   'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?q=80&w=900&auto=format&fit=crop',
   'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?q=80&w=900&auto=format&fit=crop', 5),
  ('leather-jacket', 'Leather', 'Atelier Leather Jacket', 'سترة المشغل الجلدية',
   'Aniline lambskin, saddle-stitched seams.', 'جلد حَمَل أنيلين بدرزات يدوية متينة.',
   210000, '["XS","S","M","L"]', 'Limited',
   'https://images.unsplash.com/photo-1551028719-00167b16eac5?q=80&w=900&auto=format&fit=crop',
   'https://images.unsplash.com/photo-1520975954732-35dd22299614?q=80&w=900&auto=format&fit=crop', 6),
  ('loomed-cardigan', 'Knitwear', 'Hand-Loomed Cardigan', 'كارديغان منسوج يدوياً',
   'Hand-loomed merino, horn buttons.', 'ميرينو منسوج على النول وأزرار من القرن.',
   78000, '["XS","S","M","L"]', NULL,
   'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?q=80&w=900&auto=format&fit=crop',
   'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?q=80&w=900&auto=format&fit=crop', 7),
  ('wool-blazer', 'Outerwear', 'Tailored Wool Blazer', 'بليزر صوف مفصّل',
   'Half-canvassed, relaxed straight cut.', 'بطانة نصفية وقَصّة مستقيمة مريحة.',
   129000, '["XS","S","M","L"]', NULL,
   '/images/blazer-bomber.webp',
   'https://images.unsplash.com/photo-1520975916090-3105956dac38?q=80&w=900&auto=format&fit=crop', 8);

INSERT INTO cities (name_ar, name_en, fee_cents, position) VALUES
  ('طرابلس', 'Tripoli', 500, 1),
  ('تاجوراء', 'Tajoura', 500, 2),
  ('جنزور', 'Janzour', 500, 3),
  ('الزاوية', 'Zawiya', 800, 4),
  ('صبراتة', 'Sabratha', 800, 5),
  ('زوارة', 'Zuwara', 1000, 6),
  ('غريان', 'Gharyan', 800, 7),
  ('الخمس', 'Al Khums', 800, 8),
  ('زليتن', 'Zliten', 800, 9),
  ('مصراتة', 'Misrata', 1000, 10),
  ('سرت', 'Sirte', 1200, 11),
  ('أجدابيا', 'Ajdabiya', 1200, 12),
  ('بنغازي', 'Benghazi', 1200, 13),
  ('البيضاء', 'Al Bayda', 1400, 14),
  ('درنة', 'Derna', 1400, 15),
  ('طبرق', 'Tobruk', 1500, 16),
  ('سبها', 'Sebha', 1500, 17);

INSERT INTO settings (key, value) VALUES
  ('free_delivery_over_cents', '100000'),
  -- random per database; only used to hash visitor IPs for spam limits
  ('ip_salt', lower(hex(randomblob(16))));
