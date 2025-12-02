const express = require('express')
const {open} = require('sqlite')
const sqlite3 = require('sqlite3')
const bcrypt = require('bcrypt')
const path = require('path')

const pathDb = path.join(__dirname, 'userData.db')

const app = express()

app.use(express.json())

let database = null

const initializeDbAndServer = async () => {
  try {
    database = await open({
      filename: pathDb,
      driver: sqlite3.Database,
    })

    app.listen(3000, () => {
      console.log('Server is listening at http://localhost:3000')
    })
  } catch (error) {
    console.log(`DB Error: ${error.message}`)
    process.exit(1)
  }
}

initializeDbAndServer()

// API 1
app.post('/register', async (req, res) => {
  const {username, name, password, gender, location} = req.body

  const hashedPassword = await bcrypt.hash(password, 10)

  let checkTheUserQuery = `
        SELECT
            *
        FROM
            user
        WHERE
            username = '${username}';
    `

  let dbUser = await database.get(checkTheUserQuery)

  if (dbUser === undefined) {
    let addUserQuery = `
            INSERT INTO user (
                username, name, password, gender, location
            )
            VALUES (
                '${username}',
                '${name}',
                '${hashedPassword}',
                '${gender}',
                '${location}'
            );
        `

    if (password.length < 5) {
      // Scenario 2
      res.status(400)
      res.send('Password is too short')
    } else {
      // Scenario 3
      await database.run(addUserQuery)
      res.status(200)
      res.send('User created successfully')
    }
  } else {
    // Scenario 1
    res.status(400)
    res.send('User already exists')
  }
})

//API 2
app.post('/login', async (req, res) => {
  const {username, password} = req.body

  let checkTheUserQuery = `
        SELECT
            *
        FROM
            user
        WHERE
            username = '${username}';
    `

  let dbUser = await database.get(checkTheUserQuery)

  if (dbUser === undefined) {
    // Scenario 1
    res.status(400)
    res.send('Invalid user')
  } else {
    const isValidPassword = await bcrypt.compare(password, dbUser.password)
    if (isValidPassword) {
      // Scenario 3
      res.status(200)
      res.send('Login success!')
    } else {
      // Scenario 2
      res.status(400)
      res.send('Invalid password')
    }
  }
})

//API 3
app.put('/change-password', async (req, res) => {
  const {username, oldPassword, newPassword} = req.body
  let checkTheUserQuery = `
        SELECT
            *
        FROM
            user
        WHERE
            username = '${username}';
    `

  let dbUser = await database.get(checkTheUserQuery)

  if (dbUser === undefined) {
    res.status(400)
    res.send('User not Registered')
  } else {
    const isValidPassword = await bcrypt.compare(oldPassword, dbUser.password)
    if (isValidPassword) {
      const newPasswordLength = newPassword.length
      if (newPasswordLength < 5) {
        // Scenario 2
        res.status(400)
        res.send('Password is too short')
      } else {
        // Scenario 3
        const encrypdPassword = await bcrypt.hash(newPassword, 10)
        const updatePasswordQuery = `
                    UPDATE
                        user
                    SET
                        password = '${encrypdPassword}'
                    WHERE
                        username = '${username}';
                `

        await database.run(updatePasswordQuery)
        res.status(200)
        res.send('Password updated')
      }
    } else {
      // Scenario 1
      res.status(400)
      res.send('Invalid current password')
    }
  }
})

module.exports = app
