# Vietnamese Barbershop Backend API

A comprehensive Node.js backend API for the Vietnamese Barbershop application with SQL Server integration.

## 🚀 Features

- **Authentication & Authorization**: JWT-based auth with role-based access control
- **User Management**: Registration, login, profile management
- **Service Management**: CRUD operations for barbershop services
- **Booking System**: Complete booking management with time slot availability
- **Review System**: Customer reviews and ratings
- **Loyalty Program**: Points tracking and rewards
- **AI Style Recommendations**: Store and retrieve AI-generated style suggestions
- **Gallery Management**: Image gallery for showcasing work
- **Admin Dashboard**: Comprehensive admin features

## 🛠️ Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: Microsoft SQL Server
- **Authentication**: JWT (JSON Web Tokens)
- **Validation**: Joi
- **Security**: Helmet, CORS, Rate Limiting
- **Password Hashing**: bcryptjs

## 📦 Installation

1. **Clone and setup**:
```bash
cd barbershop-backend
npm install
```

2. **Environment Configuration**:
```bash
cp .env.example .env
# Edit .env with your SQL Server credentials
```

3. **Database Setup**:
```bash
# Run the SQL schema script in your SQL Server Management Studio
# File: database/schema.sql
```

4. **Start Development Server**:
```bash
npm run dev
```

## 🔧 Environment Variables

```env
# Database Configuration
DB_SERVER=localhost
DB_DATABASE=barbershop_db
DB_USER=your_username
DB_PASSWORD=your_password
DB_PORT=1433
DB_ENCRYPT=true
DB_TRUST_SERVER_CERTIFICATE=true

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRES_IN=7d

# Server Configuration
PORT=5000
NODE_ENV=development

# CORS Configuration
FRONTEND_URL=http://localhost:6000
```

## 📊 Database Schema

### Tables:
- **Users**: Customer and staff information
- **Services**: Barbershop services and pricing
- **Staff**: Staff profiles and specialties
- **Bookings**: Appointment bookings
- **Reviews**: Customer reviews and ratings
- **Gallery**: Image gallery
- **AIStyleRecommendations**: AI-generated style suggestions
- **LoyaltyTransactions**: Points tracking

## 🔌 API Endpoints

### Authentication (`/api/auth`)
- `POST /register` - Register new user
- `POST /login` - User login
- `GET /profile` - Get current user profile
- `PUT /profile` - Update user profile

### Services (`/api/services`)
- `GET /` - Get all services
- `GET /:id` - Get service by ID
- `POST /` - Create service (Admin only)
- `PUT /:id` - Update service (Admin only)
- `DELETE /:id` - Delete service (Admin only)
- `GET /category/:category` - Get services by category

### Bookings (`/api/bookings`)
- `GET /my-bookings` - Get user's bookings
- `GET /` - Get all bookings (Admin/Staff only)
- `POST /` - Create new booking
- `PATCH /:id/status` - Update booking status (Admin/Staff only)
- `PATCH /:id/cancel` - Cancel booking
- `GET /available-slots` - Get available time slots

## 🔐 Authentication

The API uses JWT tokens for authentication. Include the token in the Authorization header:

```
Authorization: Bearer <your_jwt_token>
```

## 👥 User Roles

- **customer**: Regular customers (default)
- **staff**: Barbershop staff members
- **admin**: Full administrative access

## 📝 Request/Response Format

### Success Response:
```json
{
  "success": true,
  "message": "Operation successful",
  "data": {
    // Response data
  }
}
```

### Error Response:
```json
{
  "success": false,
  "message": "Error description",
  "errors": ["Detailed error messages"]
}
```

## 🔒 Security Features

- **Helmet**: Security headers
- **CORS**: Cross-origin resource sharing
- **Rate Limiting**: Request rate limiting
- **Input Validation**: Joi schema validation
- **Password Hashing**: bcryptjs with salt rounds
- **JWT Tokens**: Secure authentication tokens

## 🚦 Getting Started

1. **Setup SQL Server database**
2. **Configure environment variables**
3. **Run database schema script**
4. **Start the server**: `npm run dev`
5. **Test API**: Visit `http://localhost:5000/health`

## 📱 Integration with Frontend

The backend is designed to work seamlessly with the React frontend. Update the frontend's API base URL to point to this backend server.

## 🔄 Development

- **Development**: `npm run dev` (with nodemon)
- **Production**: `npm start`
- **Health Check**: `GET /health`

## 📈 Performance

- Connection pooling for SQL Server
- Request rate limiting
- Efficient database queries with indexes
- Optimized JSON responses

---

**Ready to power your Vietnamese Barbershop application! 🚀**