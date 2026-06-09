const db = require('../config/db');
const { messaging } = require('../config/firebase');

// Save or update token
exports.saveToken = async (req, res) => {
  try {
    const { token } = req.body;
    const userId = req.user.id;

    if (!token) {
      return res.status(400).json({ message: 'Token diperlukan' });
    }

    // Delete existing token for this user (to avoid duplicates)
    await db.query('DELETE FROM fcm_tokens WHERE user_id = ? AND token = ?', [userId, token]);

    // Insert new token
    await db.query(
      'INSERT INTO fcm_tokens (user_id, token) VALUES (?, ?) ON DUPLICATE KEY UPDATE updated_at = NOW()',
      [userId, token]
    );

    res.json({ message: 'Token FCM disimpan' });
  } catch (error) {
    console.error('Save token error:', error);
    res.status(500).json({ message: 'Gagal menyimpan token' });
  }
};

// Delete token (on logout)
exports.deleteToken = async (req, res) => {
  try {
    const { token } = req.body;
    const userId = req.user.id;

    if (token) {
      await db.query('DELETE FROM fcm_tokens WHERE user_id = ? AND token = ?', [userId, token]);
    } else {
      await db.query('DELETE FROM fcm_tokens WHERE user_id = ?', [userId]);
    }

    res.json({ message: 'Token dihapus' });
  } catch (error) {
    console.error('Delete token error:', error);
    res.status(500).json({ message: 'Gagal menghapus token' });
  }
};

// controllers/fcmController.js (updated)
async function sendToUser(userId, title, body, data = {}) {
  try {
    // 1. Get all tokens for this user
    const [tokens] = await db.query('SELECT token FROM fcm_tokens WHERE user_id = ?', [userId]);
    if (!tokens.length) {
      console.log(`No tokens for user ${userId}`);
      return;
    }

    const tokenList = tokens.map(row => row.token);
    const totalTickets = 1; // this function is called per ticket, so single ticket

    // 2. Build the message exactly like the old worker
    const message = {
      tokens: tokenList,
      notification: {
        title: title,
        body: body,
      },
      data: {
        url: '/',                       // default, but we'll use ticket_id later
        ticket_id: String(data.ticket_id || ''),
      },
      android: {
        priority: 'high',
        notification: {
          title: title,
          body: body,
          icon: '/logo.png',
        },
      },
      webpush: {
        fcmOptions: {
          link: data.ticket_id ? `/tickets/${data.ticket_id}` : '/',
        },
        headers: {
          Urgency: 'high',
        },
      },
    };

    // 3. Send the multicast
    // const response = await messaging.sendEachForMulticast(message);
    // console.log(`Push to user ${userId}: successCount=${response.successCount}, failureCount=${response.failureCount}`);

    // 4. Remove invalid tokens
    for (let i = 0; i < response.responses.length; i++) {
      if (!response.responses[i].success) {
        await db.query('DELETE FROM fcm_tokens WHERE token = ?', [tokenList[i]]);
      }
    }
  } catch (error) {
    console.error(`Failed to send push to user ${userId}:`, error);
  }
}

module.exports.sendToUser = sendToUser;