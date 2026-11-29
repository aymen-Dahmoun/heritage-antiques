import assert from 'node:assert'

const BASE_URL = 'http://localhost:5000'

async function runTests() {
  console.log('🧪 Starting Heritage & Co. Backend & API Verification...\n')

  // 1. Health check
  console.log('1. Checking GET /api/health...')
  const healthRes = await fetch(`${BASE_URL}/api/health`)
  assert.strictEqual(healthRes.status, 200, 'Health check should return 200')
  const healthData = await healthRes.json()
  assert.strictEqual(healthData.status, 'ok', 'Status should be ok')
  console.log('   ✓ Health check passed\n')

  // 2. Public antiques catalog
  console.log('2. Checking public GET /api/antiques...')
  const catalogRes = await fetch(`${BASE_URL}/api/antiques`)
  assert.strictEqual(catalogRes.status, 200, 'Catalog should return 200')
  const catalog = await catalogRes.json()
  assert.ok(Array.isArray(catalog), 'Catalog should be an array')
  assert.strictEqual(catalog.length, 20, 'Catalog should contain 20 seeded items')
  const sample = catalog[0]
  assert.ok(sample.id, 'Antique must have an id')
  assert.ok(sample.name, 'Antique must have a name')
  assert.ok(sample.price > 0, 'Antique must have a positive price')
  assert.ok(sample.image.startsWith('/files/images/'), 'Image path should point to /files/images/')
  console.log(`   ✓ Found ${catalog.length} items. Sample: "${sample.name}" (${sample.reference})\n`)

  // 3. Static image serving
  console.log('3. Checking static image serving at /files/images/...')
  const imageRes = await fetch(`${BASE_URL}${sample.image}`)
  assert.strictEqual(imageRes.status, 200, 'Static image should return 200')
  const contentType = imageRes.headers.get('content-type')
  assert.ok(contentType.includes('image'), `Content-Type should be image, got ${contentType}`)
  console.log(`   ✓ Image served with Content-Type: ${contentType}\n`)

  // 4. Unauthorized rejection
  console.log('4. Verifying rejection of unauthenticated POST /api/antiques...')
  const unauthRes = await fetch(`${BASE_URL}/api/antiques`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Hacker Antique', price: 9999 }),
  })
  assert.strictEqual(unauthRes.status, 401, 'Unauthorized request must be 401')
  console.log('   ✓ Unauthenticated POST correctly rejected with 401\n')

  // 5. Admin Login with invalid credentials
  console.log('5. Checking admin login failure with invalid password...')
  const badLoginRes = await fetch(`${BASE_URL}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'wrongPassword!' }),
  })
  assert.strictEqual(badLoginRes.status, 401, 'Bad credentials should return 401')
  console.log('   ✓ Bad credentials rejected\n')

  // 6. Admin Login with valid credentials
  console.log('6. Logging in with admin credentials...')
  const loginRes = await fetch(`${BASE_URL}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'admin123' }),
  })
  assert.strictEqual(loginRes.status, 200, 'Valid login should return 200')
  const loginData = await loginRes.json()
  assert.ok(loginData.token, 'Token should be returned')
  assert.strictEqual(loginData.admin.username, 'admin')
  const token = loginData.token
  console.log('   ✓ Received JWT token\n')

  // 7. Verify GET /api/admin/me
  console.log('7. Checking GET /api/admin/me with JWT...')
  const meRes = await fetch(`${BASE_URL}/api/admin/me`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  assert.strictEqual(meRes.status, 200)
  const meData = await meRes.json()
  assert.strictEqual(meData.admin.username, 'admin')
  console.log(`   ✓ Admin session verified for "${meData.admin.username}"\n`)

  // 8. Create new antique with image upload
  console.log('8. Testing POST /api/antiques with image file upload...')
  // Create a 100KB dummy JPEG buffer
  const dummyBuffer = Buffer.alloc(100 * 1024, 0xff)
  const formData = new FormData()
  formData.append('name', 'Late Roman Gold Solidus')
  formData.append('category', 'Numismatics')
  formData.append('epoch', 'c. 395 CE')
  formData.append('yearCreated', '395')
  formData.append('price', '4200')
  formData.append('inventory', '1')
  formData.append('featured', 'true')
  formData.append('maker', 'Constantinople Mint')
  formData.append('origin', 'Byzantium')
  formData.append('materials', '24k Gold')
  formData.append('dimensions', '21 mm; 4.45 g')
  formData.append('condition', 'Extremely Fine')
  formData.append('certificate', 'Certificate of Numismatic Authenticity')
  formData.append('summary', 'An exceptionally struck gold solidus of Emperor Arcadius.')
  formData.append('description', 'A pristine example from the Eastern Roman Empire.')
  formData.append('provenance', 'Private Swiss Collection, 1974.')
  formData.append(
    'image',
    new Blob([dummyBuffer], { type: 'image/jpeg' }),
    'roman-solidus.jpg'
  )

  const createRes = await fetch(`${BASE_URL}/api/antiques`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  })
  assert.strictEqual(createRes.status, 201, `Create antique should return 201, got ${createRes.status}`)
  const created = await createRes.json()
  assert.strictEqual(created.name, 'Late Roman Gold Solidus')
  assert.strictEqual(created.featured, true)
  assert.ok(created.image.includes('roman-solidus'), 'Image path should include original filename')
  console.log(`   ✓ Created item "${created.name}" (ID: ${created.id}, Ref: ${created.reference}, Image: ${created.image})\n`)

  // Verify newly created item appears in catalog
  const catalogAfterCreate = await (await fetch(`${BASE_URL}/api/antiques`)).json()
  assert.strictEqual(catalogAfterCreate.length, 21, 'Catalog should now contain 21 items')

  // 9. Verify 5MB upload limit rejection
  console.log('9. Testing rejection of image exceeding 5MB limit...')
  // Create a 5.5MB dummy buffer
  const bigBuffer = Buffer.alloc(5.5 * 1024 * 1024, 0x00)
  const bigFormData = new FormData()
  bigFormData.append('name', 'Oversized Item')
  bigFormData.append('category', 'Sculpture')
  bigFormData.append('price', '1000')
  bigFormData.append(
    'image',
    new Blob([bigBuffer], { type: 'image/jpeg' }),
    'huge-image.jpg'
  )

  const bigRes = await fetch(`${BASE_URL}/api/antiques`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: bigFormData,
  })
  assert.strictEqual(bigRes.status, 400, 'Oversized file must be rejected with 400')
  const bigError = await bigRes.json()
  assert.ok(bigError.error.includes('5MB'), 'Error message should mention 5MB limit')
  console.log(`   ✓ Correctly rejected oversized file: "${bigError.error}"\n`)

  // 10. Update antique
  console.log(`10. Testing PUT /api/antiques/${created.id}...`)
  const updateFormData = new FormData()
  updateFormData.append('name', 'Late Roman Gold Solidus (Conserved)')
  updateFormData.append('price', '4800')
  updateFormData.append('category', 'Numismatics')

  const updateRes = await fetch(`${BASE_URL}/api/antiques/${created.id}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}` },
    body: updateFormData,
  })
  assert.strictEqual(updateRes.status, 200, 'Update should return 200')
  const updated = await updateRes.json()
  assert.strictEqual(updated.name, 'Late Roman Gold Solidus (Conserved)')
  assert.strictEqual(updated.price, 4800)
  console.log(`   ✓ Updated title to "${updated.name}" and price to ${updated.price}\n`)

  // 11. Delete antique
  console.log(`11. Testing DELETE /api/antiques/${created.id}...`)
  const deleteRes = await fetch(`${BASE_URL}/api/antiques/${created.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
  assert.strictEqual(deleteRes.status, 200, 'Delete should return 200')
  const deleteResult = await deleteRes.json()
  assert.strictEqual(deleteResult.success, true)
  console.log(`   ✓ Item successfully deleted: "${deleteResult.message}"\n`)

  // 12. Confirm item 404s after deletion
  console.log('12. Verifying GET /api/antiques/:id returns 404 after deletion...')
  const getDeletedRes = await fetch(`${BASE_URL}/api/antiques/${created.id}`)
  assert.strictEqual(getDeletedRes.status, 404, 'Deleted item should return 404')
  console.log('   ✓ Deleted item correctly returns 404\n')

  // Catalog back to 20
  const finalCatalog = await (await fetch(`${BASE_URL}/api/antiques`)).json()
  assert.strictEqual(finalCatalog.length, 20, 'Catalog should be back to 20 items')
  console.log('   ✓ Catalog size restored to 20 items\n')

  console.log('🎉 ALL 12 BACKEND & API VERIFICATION TESTS PASSED!\n')
}

runTests().catch((err) => {
  console.error('❌ Test failed:', err)
  process.exit(1)
})
