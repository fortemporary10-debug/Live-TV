path = r"D:\Antigravity\Projects\sae-rit-tool-management\prisma\schema.prisma"

with open(path, 'rb') as f:
    content = f.read()

old = b"""  items BorrowingItem[]

  @@map("borrowings")
}

model BorrowingItem {"""

new = b"""  items BorrowingItem[]
  returnProofs ReturnProof[]

  @@map("borrowings")
}

model ReturnProof {
  id          Int      @id @default(autoincrement())
  borrowingId Int      @map("borrowing_id")
  toolId      Int      @map("tool_id")
  photoUrl    String   @map("photo_url")
  location    String?  @map("location")
  createdAt   DateTime @default(now()) @map("created_at")

  borrowing Borrowing @relation(fields: [borrowingId], references: [id], onDelete: Cascade)
  tool      Tool      @relation(fields: [toolId], references: [id])

  @@unique([borrowingId, toolId])
  @@map("return_proofs")
}

model BorrowingItem {"""

if old in content:
    content = content.replace(old, new, 1)
    with open(path, 'wb') as f:
        f.write(content)
    print("Schema updated successfully")
else:
    print("ERROR: Could not find the old text")
    print("Looking for:", repr(old[:50]))
