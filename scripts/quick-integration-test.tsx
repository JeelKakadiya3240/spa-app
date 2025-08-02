// Run this in your browser console on the integrated booking page
async function quickTest() {
  console.log("🧪 Starting integrated booking test...")

  // Test API endpoints
  try {
    const locationsRes = await fetch("/api/locations")
    const locations = await locationsRes.json()
    console.log("✅ Locations loaded:", locations.locations?.length || 0)

    const treatmentsRes = await fetch("/api/treatments/enhanced?include_requirements=true")
    const treatments = await treatmentsRes.json()
    console.log("✅ Treatments loaded:", treatments.treatments?.length || 0)

    // Check if treatments have requirements
    const treatmentsWithRooms = treatments.treatments?.filter(
      (t) => t.room_requirements && t.room_requirements.length > 0,
    )
    console.log("✅ Treatments with room requirements:", treatmentsWithRooms?.length || 0)

    console.log("🎉 Basic API test completed successfully!")
  } catch (error) {
    console.error("❌ Test failed:", error)
  }
}

// Run the test
quickTest()
