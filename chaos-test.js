const axios = require('axios');

async function runChaosTest() {
  const orderId = "chaos-order-" + Date.now();
  const baseUrl = "http://localhost:3001/orders/webhook/shopify";
  
  console.log(`Starting Chaos Test for order: ${orderId}`);
  
  const updates = [];
  let latestDate = new Date(0);
  let expectedFinalAddress = "";

  for (let i = 0; i < 100; i++) {
    //create random time
    const randomTime = Date.now() + Math.floor(Math.random() * 1000000);
    const timestamp = new Date(randomTime);
    const address = `Address Version ${i}`;

    //save latest date to check on it later
    if (timestamp > latestDate) {
      latestDate = timestamp;
      expectedFinalAddress = address;
    }
    
    updates.push(
      axios.post(baseUrl, {
        id: orderId,
        updated_at: timestamp.toISOString(),
        order_number: `${i}`,
        email: `user.${i.toString().padStart(3, '0')}@example.com`,
        customer_name: `User ${i}`,
        status: "PROCESSING",
        shipping_address: { address1: address }
      }).catch(err => {
        //save error type (is it because of rate limit or another error)
        return { 
          status: err.response?.status, 
          data: err.response?.data || { status: 'failed' } 
        };
      })
    );
  }

  console.log("Sending 100 simultaneous requests...");
  const results = await Promise.all(updates);
  
  //analyze results
  const queued = results.filter(r => r.data?.status === 'queued').length;
  const processed = results.filter(r => r.data?.status === 'processed' || r.status === 201).length;
  const ignored = results.filter(r => r.data?.status === 'ignored').length;
  const throttled = results.filter(r => r.status === 429).length;
  const failed = results.filter(r => !r.data?.status && r.status !== 201 && r.status !== 429).length;

  console.log("--- Chaos Test Results ---");
  console.log(`Total Requests: 100`);
  console.log(`Queued: ${queued}`);
  console.log(`Processed: ${processed}`);
  console.log(`Ignored (Outdated): ${ignored}`);
  console.log(`Throttled (Rate Limited): ${throttled}`);
  console.log(`Failed/Error: ${failed}`);
  console.log("----------------------------");

  // Wait for queue to finish processing
  console.log("Waiting 3 seconds for queue processing to complete...");
  await new Promise(resolve => setTimeout(resolve, 3000));

  //final check
  try {
    const response = await axios.get(`http://localhost:3001/orders/${orderId}`);
    const finalOrder = response.data;
    
    let actualAddress = "undefined";
    if (finalOrder?.shippingAddress) {
      try {
        const parsed = JSON.parse(finalOrder.shippingAddress);
        actualAddress = parsed.address1;
      } catch (e) {
        actualAddress = finalOrder.shippingAddress;
      }
    }

    console.log(`Verification:`);
    console.log(`Expected Latest Address: ${expectedFinalAddress}`);
    console.log(`Actual Address in DB:   ${actualAddress}`);

    if (actualAddress === expectedFinalAddress) {
      console.log("SUCCESS: The system correctly kept the most recent update!");
    } else {
      console.log("FAILURE: Data inconsistency detected!");
    }
  } catch (e) {
    console.log(`Verification Failed: ${e.message}`);
  }
}

runChaosTest();
