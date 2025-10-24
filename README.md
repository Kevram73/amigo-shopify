# Amigo.Click Backend API

A powerful referral and rewards platform backend built with Node.js, Express, TypeScript, and MongoDB. Amigo.Click helps businesses grow through gamified referral marketing with features like Spin-the-Wheel and pyramid reward systems.

## 🚀 Features

- **One-click referrals**: Users instantly share product links with friends
- **Gamified rewards**: Spin-the-Wheel prizes and pyramid reward systems
- **Customizable campaigns**: Flexible reward structures and conditions
- **Analytics dashboard**: Comprehensive tracking and reporting
- **Shopify integration**: Seamless e-commerce platform integration
- **Multi-tenant architecture**: Support for multiple merchants
- **Real-time tracking**: Live referral and conversion monitoring

## 🏗️ Architecture

- **Framework**: Express.js with TypeScript
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT-based with refresh tokens
- **Validation**: Joi schema validation
- **Logging**: Winston with structured logging
- **API Documentation**: Swagger/OpenAPI 3.0
- **Security**: Helmet, CORS, rate limiting

## 📦 Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd amigo-backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment setup**
   ```bash
   cp env.example .env
   # Edit .env with your configuration
   ```

4. **Database setup**
   ```bash
   # Make sure MongoDB is running
   mongod
   ```

5. **Start development server**
   ```bash
   npm run dev
   ```

## 🔧 Configuration

### Environment Variables

```env
# Server Configuration
NODE_ENV=development
PORT=3000
HOST=localhost

# Database
MONGODB_URI=mongodb://localhost:27017/amigo-click

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-here
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=your-refresh-secret-key-here
JWT_REFRESH_EXPIRES_IN=30d

# Shopify Configuration
SHOPIFY_API_KEY=your-shopify-api-key
SHOPIFY_API_SECRET=your-shopify-api-secret
SHOPIFY_WEBHOOK_SECRET=your-shopify-webhook-secret
SHOPIFY_SCOPES=read_products,write_products,read_orders,write_orders

# Email Configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

## 📚 API Documentation

Once the server is running, visit:
- **API Documentation**: `http://localhost:3000/api-docs`
- **Health Check**: `http://localhost:3000/health`

### Key Endpoints

#### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user profile
- `POST /api/auth/refresh` - Refresh access token

#### Merchants
- `GET /api/merchants/profile` - Get merchant profile
- `PUT /api/merchants/profile` - Update merchant profile
- `GET /api/merchants/dashboard` - Get dashboard data

#### Campaigns
- `GET /api/campaigns` - Get all campaigns
- `POST /api/campaigns` - Create new campaign
- `GET /api/campaigns/:id` - Get campaign by ID
- `PUT /api/campaigns/:id` - Update campaign
- `POST /api/campaigns/:id/activate` - Activate campaign

#### Referrals
- `POST /api/referrals/track` - Track referral click
- `GET /api/referrals/:code` - Get referral by code
- `GET /api/referrals` - Get user's referrals

#### Rewards
- `GET /api/rewards` - Get user's rewards
- `POST /api/rewards/:id/claim` - Claim reward

#### Analytics
- `GET /api/analytics/overview` - Get analytics overview
- `GET /api/analytics/campaigns` - Get campaign analytics
- `GET /api/analytics/referrals` - Get referral analytics

#### Shopify Integration
- `POST /api/shopify/install` - Install Shopify app
- `GET /api/shopify/callback` - OAuth callback
- `POST /api/shopify/webhooks` - Handle webhooks
- `POST /api/shopify/connect` - Connect store
- `POST /api/shopify/sync` - Sync data

## 🗄️ Database Schema

### Core Models

- **User**: User accounts and authentication
- **Merchant**: Business profiles and settings
- **Campaign**: Referral campaigns and configurations
- **Customer**: Customer profiles and referral codes
- **Referral**: Referral tracking and conversions
- **Reward**: Reward management and claiming
- **Analytics**: Performance metrics and reporting

### Key Relationships

```
User (1:1) Merchant
Merchant (1:N) Campaign
Merchant (1:N) Customer
Campaign (1:N) Referral
Customer (1:N) Referral
Referral (1:N) Reward
```

## 🎮 Gamification Features

### Spin-the-Wheel
- Configurable probability segments
- Multiple reward types (discount, points, products)
- Real-time spin tracking

### Pyramid System
- Multi-level referral rewards
- Progressive reward structures
- Achievement tracking

### Custom Rewards
- Flexible reward configurations
- Percentage and fixed amounts
- Product-based rewards

## 🔒 Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Rate limiting
- CORS protection
- Helmet security headers
- Input validation and sanitization
- Webhook signature verification

## 📊 Analytics & Reporting

- Real-time referral tracking
- Conversion rate monitoring
- Revenue attribution
- Customer lifetime value
- Campaign performance metrics
- Custom date range filtering

## 🚀 Deployment

### Production Setup

1. **Environment Configuration**
   ```bash
   NODE_ENV=production
   MONGODB_URI=mongodb://your-production-db
   JWT_SECRET=your-production-secret
   ```

2. **Build and Start**
   ```bash
   npm run build
   npm start
   ```

3. **Process Management**
   ```bash
   # Using PM2
   pm2 start dist/index.js --name amigo-backend
   ```

### Docker Deployment

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY dist ./dist
EXPOSE 3000
CMD ["node", "dist/index.js"]
```

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch
```

## 📝 Development

### Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build TypeScript to JavaScript
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint errors

### Code Structure

```
src/
├── config/          # Database and app configuration
├── controllers/     # Route controllers
├── middleware/      # Custom middleware
├── models/          # Mongoose models
├── routes/          # API routes
├── types/           # TypeScript type definitions
├── utils/           # Utility functions
└── index.ts         # Application entry point
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new features
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Contact the development team
- Check the API documentation at `/api-docs`

## 🔮 Roadmap

- [ ] WooCommerce integration
- [ ] Advanced analytics dashboard
- [ ] Mobile app API endpoints
- [ ] Webhook management system
- [ ] Multi-language support
- [ ] Advanced gamification features
- [ ] A/B testing framework
- [ ] Real-time notifications
