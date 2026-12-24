-- Product photographs for the hero look pieces: each catalogue piece now shows
-- its own product shot (no model), so the same item looks identical in every look.
-- Detail images are unchanged.

UPDATE products SET image_front = '/images/pieces/wool-coat.jpg' WHERE id = 'wool-coat';
UPDATE products SET image_front = '/images/pieces/leather-tote.jpg' WHERE id = 'leather-tote';
UPDATE products SET image_front = '/images/pieces/cashmere-turtle.jpg' WHERE id = 'cashmere-turtle';
UPDATE products SET image_front = '/images/pieces/double-trench.jpg' WHERE id = 'double-trench';
UPDATE products SET image_front = '/images/pieces/silk-shirt.jpg' WHERE id = 'silk-shirt';
UPDATE products SET image_front = '/images/pieces/leather-jacket.jpg' WHERE id = 'leather-jacket';
UPDATE products SET image_front = '/images/pieces/loomed-cardigan.jpg' WHERE id = 'loomed-cardigan';
