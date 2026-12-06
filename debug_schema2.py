path = r"D:\Antigravity\Projects\sae-rit-tool-management\prisma\schema.prisma"

with open(path, 'rb') as f:
    content = f.read()

# Find the items line in Borrowing model
idx = content.find(b"items BorrowingItem")
print("Found at:", idx)
print(repr(content[idx-10:idx+200]))
