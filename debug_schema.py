path = r"D:\Antigravity\Projects\sae-rit-tool-management\prisma\schema.prisma"

with open(path, 'rb') as f:
    content = f.read()

# Find the Borrowing model section
idx = content.find(b"model Borrowing {")
print("model Borrowing at:", idx)
# Print from there for 300 bytes
print(repr(content[idx:idx+300]))
