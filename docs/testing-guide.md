# System Testing Guide

This guide provides comprehensive instructions for testing your spa management application.

## Quick Start Testing

### 1. Automated Testing
Visit `/test-system` and click "Run All Tests" to execute the complete test suite.

### 2. System Status Check
Visit `/system-status` to verify all systems are healthy (should show 8 Healthy, 0 Errors).

## Manual Testing Checklist

### Environment & Configuration
- [ ] Environment variables are properly set
- [ ] Database connection is successful
- [ ] All API endpoints respond correctly

### Core Features

#### Locations Management
- [ ] Visit `/locations` - displays location cards
- [ ] Visit `/admin/locations` - admin interface loads
- [ ] Create new location works
- [ ] Edit existing location works
- [ ] Location search/filter functions

#### Client Management
- [ ] Visit `/clients` - displays client list
- [ ] Search functionality works
- [ ] Create new client profile
- [ ] Edit client information
- [ ] Client details modal opens correctly

#### Treatments
- [ ] Visit `/treatments` - displays treatment list
- [ ] Treatment categories work
- [ ] Treatment details are accurate
- [ ] Pricing displays correctly

#### Booking System
- [ ] Visit `/booking` - booking form loads
- [ ] Room availability checks work
- [ ] Date/time selection functions
- [ ] Appointment creation succeeds
- [ ] Confirmation emails (if configured)

#### Admin Features
- [ ] Visit `/admin/management` - admin dashboard
- [ ] User management functions
- [ ] System settings work
- [ ] Reports generate correctly

### API Testing

#### Test Each Endpoint
\`\`\`bash
# Locations
GET /api/locations
POST /api/locations

# Clients  
GET /api/clients
POST /api/clients

# Treatments
GET /api/treatments
POST /api/treatments

# Rooms
GET /api/rooms
POST /api/rooms

# Room Types
GET /api/room-types
POST /api/room-types

# Equipment
GET /api/equipment
POST /api/equipment
\`\`\`

### Database Testing

#### Verify Data Integrity
- [ ] All required tables exist
- [ ] Foreign key relationships work
- [ ] Sample data is present
- [ ] CRUD operations function correctly

#### Test Data Creation
- [ ] Create test location
- [ ] Create test client
- [ ] Create test appointment
- [ ] Verify data persistence

### UI/UX Testing

#### Responsive Design
- [ ] Mobile view (< 768px)
- [ ] Tablet view (768px - 1024px)
- [ ] Desktop view (> 1024px)
- [ ] Navigation works on all sizes

#### User Experience
- [ ] Loading states display
- [ ] Error messages are clear
- [ ] Success notifications appear
- [ ] Forms validate properly

#### Accessibility
- [ ] Keyboard navigation works
- [ ] Screen reader compatibility
- [ ] Color contrast is adequate
- [ ] Alt text for images

### Performance Testing

#### Load Times
- [ ] Pages load under 3 seconds
- [ ] API responses under 1 second
- [ ] Images optimize properly
- [ ] No console errors

#### Browser Compatibility
- [ ] Chrome (latest)
- [ ] Firefox (latest)
- [ ] Safari (latest)
- [ ] Edge (latest)

## Test Data Creation

### Sample Locations
\`\`\`json
{
  "name": "Downtown Wellness Center",
  "address": "123 Main Street",
  "city": "Anytown",
  "state": "CA",
  "zip_code": "12345",
  "phone": "(555) 123-4567",
  "email": "info@downtown-wellness.com"
}
\`\`\`

### Sample Clients
\`\`\`json
{
  "first_name": "John",
  "last_name": "Doe",
  "email": "john.doe@example.com",
  "phone": "(555) 987-6543",
  "date_of_birth": "1985-06-15",
  "marketing_consent": true
}
\`\`\`

### Sample Treatments
\`\`\`json
{
  "name": "Deep Tissue Massage",
  "description": "Therapeutic massage targeting deep muscle layers",
  "duration": 60,
  "base_price": 120.00
}
\`\`\`

## Troubleshooting

### Common Issues

#### Environment Variables Not Set
- Check `.env.local` file exists
- Verify variable names are correct
- Restart development server

#### Database Connection Errors
- Verify Supabase credentials
- Check network connectivity
- Confirm database is accessible

#### API Errors
- Check console for detailed errors
- Verify request format
- Confirm endpoint URLs

#### UI Issues
- Clear browser cache
- Check for JavaScript errors
- Verify component imports

### Debug Tools

#### Browser DevTools
- Network tab for API calls
- Console for JavaScript errors
- Elements tab for CSS issues

#### Application Logs
- Server logs for API errors
- Database logs for query issues
- Application performance metrics

## Deployment Testing

### Pre-Deployment Checklist
- [ ] All tests pass locally
- [ ] Environment variables configured
- [ ] Database migrations complete
- [ ] Static assets optimized

### Post-Deployment Verification
- [ ] Application loads correctly
- [ ] All features function as expected
- [ ] Performance meets requirements
- [ ] Error monitoring active

## Continuous Testing

### Automated Test Suite
- Set up CI/CD pipeline
- Run tests on every commit
- Monitor test coverage
- Alert on test failures

### Regular Manual Testing
- Weekly feature testing
- Monthly full system test
- Quarterly performance review
- Annual security audit

## Reporting Issues

When reporting bugs or issues:

1. **Environment Details**
   - Browser and version
   - Operating system
   - Screen resolution

2. **Steps to Reproduce**
   - Exact steps taken
   - Expected behavior
   - Actual behavior

3. **Supporting Information**
   - Screenshots or videos
   - Console error messages
   - Network request details

4. **Impact Assessment**
   - Severity level
   - Affected users
   - Business impact
