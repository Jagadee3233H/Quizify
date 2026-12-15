import fetch from 'node-fetch';

const baseUrl = 'http://localhost:5000';

async function testRegister() {
  try {
    const response = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Persistence Test',
        email: 'persist@example.com',
        password: 'Password123!'
      })
    });

    const data = await response.json();
    console.log('Register response:', {
      status: response.status,
      data
    });

    if (response.ok) {
      // Check if user was created by fetching the user
      const meResponse = await fetch(`${baseUrl}/api/auth/me`, {
        credentials: 'include'
      });
      const meData = await meResponse.json();
      console.log('Me response:', {
        status: meResponse.status,
        data: meData
      });
    }
  } catch (error) {
    console.error('Error:', error);
  }
}

testRegister();