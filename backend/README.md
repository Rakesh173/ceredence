# Credence Backend API

A comprehensive backend API for the Credence Employee Promise Management System, built with Node.js, Express, MongoDB, and JWT authentication.

## Features

- **JWT Authentication**: Secure authentication with email as primary key
- **User Management**: Complete user registration, login, and profile management
- **Promise Management**: Create, update, fulfill, and break promises with blockchain integration
- **HR Dashboard**: Comprehensive HR tools for employee management and analytics
- **Analytics**: Advanced analytics and reporting with predictive insights
- **Blockchain Integration**: Stacks blockchain integration for promise verification
- **MongoDB**: Robust data storage with Mongoose ODM
- **Rate Limiting**: Built-in rate limiting and security measures
- **Validation**: Comprehensive input validation with Joi
- **Error Handling**: Centralized error handling with custom error classes

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose
- **Authentication**: JWT (JSON Web Tokens)
- **Validation**: Joi
- **Blockchain**: Stacks.js
- **Security**: Helmet, CORS, Rate Limiting
- **File Processing**: Multer, Puppeteer, CSV Writer

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   ```bash
   cp env.example .env
   ```
   
   Update the `.env` file with your configuration:
   ```env
   # Server Configuration
   PORT=5000
   NODE_ENV=development

   # Database Configuration
   MONGODB_URI=mongodb://localhost:27017/credence

   # JWT Configuration
   JWT_SECRET=your-super-secret-jwt-key-here
   JWT_EXPIRE=7d

   # Stacks Blockchain Configuration
   STACKS_NETWORK=testnet
   STACKS_API_URL=https://stacks-node-api.testnet.stacks.co
   STACKS_CONTRACT_ADDRESS=SP2J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKNRV9EJ7
   ```

4. **Start the server**
   ```bash
   # Development
   npm run dev

   # Production
   npm start
   ```

## API Endpoints

### Authentication (`/api/auth`)
- `POST /register` - Register new user
- `POST /login` - User login
- `POST /hr-login` - HR login with access code
- `POST /refresh` - Refresh JWT token
- `GET /me` - Get current user
- `POST /logout` - User logout
- `GET /check-email/:email` - Check if email exists
- `GET /check-wallet/:address` - Check if wallet exists
- `POST /verify-hr-code` - Verify HR access code

### Users (`/api/users`)
- `GET /profile` - Get user profile
- `PUT /profile` - Update user profile
- `GET /stats` - Get user statistics
- `GET /promises` - Get user's promises
- `GET /:id` - Get user by ID (HR only)
- `GET /:id/promises` - Get user's promise history
- `PUT /:id/prom-balance` - Update PROM balance (HR only)
- `GET /search` - Search users (HR only)
- `GET /company/all` - Get all company users (HR only)

### Promises (`/api/promises`)
- `POST /` - Create new promise
- `GET /` - Get user's promises
- `GET /:id` - Get promise by ID
- `PUT /:id` - Update promise
- `PUT /:id/action` - Fulfill or break promise
- `POST /:id/comments` - Add comment to promise
- `POST /:id/milestones` - Add milestone to promise
- `PUT /:id/milestones/:milestoneId` - Complete milestone
- `GET /search` - Search promises
- `GET /stats` - Get promise statistics
- `GET /overdue` - Get overdue promises
- `DELETE /:id` - Delete promise

### HR Dashboard (`/api/hr`)
- `GET /dashboard` - Get HR dashboard overview
- `GET /employees` - Get all employees
- `GET /employees/:id` - Get employee details
- `GET /employees/:id/promises` - Get employee's promises
- `PUT /employees/:id/prom-balance` - Update employee PROM balance
- `GET /analytics` - Get company analytics
- `GET /analytics/history` - Get analytics history
- `POST /analytics/generate` - Generate analytics report
- `GET /departments` - Get department statistics
- `GET /top-performers` - Get top performers
- `GET /at-risk` - Get employees needing attention
- `GET /export/employees` - Export employee data
- `GET /export/promises` - Export promise data
- `PUT /company/settings` - Update company settings
- `GET /company/settings` - Get company settings

### Analytics (`/api/analytics`)
- `GET /overview` - Get analytics overview
- `GET /history` - Get analytics history
- `GET /trends` - Get performance trends
- `GET /departments` - Get department analytics
- `GET /categories` - Get category analytics
- `GET /top-performers` - Get top performers
- `GET /at-risk` - Get at-risk employees
- `GET /predictions` - Get predictive analytics
- `POST /generate-report` - Generate custom report

### Blockchain (`/api/blockchain`)
- `GET /network-info` - Get blockchain network info
- `GET /balance/:address` - Get user's blockchain balance
- `GET /promises/:address` - Get promise transaction history
- `GET /contract/state` - Get smart contract state
- `POST /verify-promise` - Verify promise on blockchain
- `GET /transaction/:txId` - Get transaction status
- `POST /estimate-cost` - Estimate transaction cost
- `GET /events` - Get blockchain events
- `GET /stats/:address` - Get user's blockchain statistics
- `POST /validate-address` - Validate wallet address
- `GET /contract/abi` - Get contract ABI

## Database Models

### User Model
- Email (primary key)
- Wallet address
- Personal information (name, company, department, role)
- Promise statistics (score, balance, counts)
- HR permissions and access codes

### Promise Model
- Promise details (title, description, category)
- Creator information
- Stake amount and deadline
- Status tracking (active, fulfilled, broken, overdue)
- Blockchain transaction details
- Comments and milestones

### Company Model
- Company information and settings
- HR access codes
- Department management
- Subscription and feature flags
- Statistics and analytics

### Analytics Model
- Time-series analytics data
- Performance metrics
- Department and category breakdowns
- Predictive analytics
- Custom insights and recommendations

## Security Features

- **JWT Authentication**: Secure token-based authentication
- **Rate Limiting**: Prevents abuse and DDoS attacks
- **Input Validation**: Comprehensive validation with Joi
- **CORS Protection**: Configurable cross-origin resource sharing
- **Helmet Security**: Security headers and protection
- **Error Handling**: Secure error responses without data leakage
- **Company Isolation**: Users can only access their company's data

## Blockchain Integration

The backend integrates with the Stacks blockchain for:
- Promise creation and verification
- Stake management
- Transaction history
- Smart contract interactions
- Address validation

## Development

### Project Structure
```
backend/
├── models/          # MongoDB models
├── routes/          # API route handlers
├── middleware/      # Custom middleware
├── server.js        # Main server file
├── package.json     # Dependencies
└── README.md        # Documentation
```

### Environment Variables
- `PORT`: Server port (default: 5000)
- `NODE_ENV`: Environment (development/production)
- `MONGODB_URI`: MongoDB connection string
- `JWT_SECRET`: JWT signing secret
- `JWT_EXPIRE`: JWT expiration time
- `STACKS_NETWORK`: Blockchain network (testnet/mainnet)
- `STACKS_API_URL`: Stacks API endpoint
- `STACKS_CONTRACT_ADDRESS`: Smart contract address

### Testing
```bash
npm test
```

### Linting
```bash
npm run lint
```

## Deployment

1. **Production Environment**
   ```bash
   NODE_ENV=production npm start
   ```

2. **Docker Deployment**
   ```bash
   docker build -t credence-backend .
   docker run -p 5000:5000 credence-backend
   ```

3. **Environment Variables**
   - Set all required environment variables
   - Use strong JWT secrets
   - Configure MongoDB connection
   - Set up blockchain network

## API Documentation

The API follows RESTful conventions with:
- JSON request/response format
- HTTP status codes
- Consistent error handling
- Pagination support
- Search and filtering
- Rate limiting

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For support and questions:
- Create an issue in the repository
- Contact the development team
- Check the documentation

## Changelog

### v1.0.0
- Initial release
- Complete API implementation
- JWT authentication
- MongoDB integration
- Blockchain integration
- HR dashboard
- Analytics and reporting
