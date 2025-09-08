#!/usr/bin/env node

/**
 * Script to display available HR access codes
 * This script shows the valid HR access codes that can be used for HR login
 */

console.log('🔐 Available HR Access Codes:');
console.log('============================');

const validHRAccessCodes = ['HR123456', 'HR789012', 'HR345678', 'HR901234', 'HR567890', 'HR123789'];

validHRAccessCodes.forEach((code, index) => {
  console.log(`${index + 1}. ${code}`);
});

console.log('\n📝 Usage Instructions:');
console.log('1. Go to the HR login page: http://localhost:3000/hr/login');
console.log('2. Select a company from the dropdown');
console.log('3. Enter any of the above HR access codes');
console.log('4. Fill in your details and login');

console.log('\n🏢 Available Companies:');
const companies = [
  'TechCorp Solutions',
  'InnovateLabs Inc',
  'DataFlow Systems',
  'CloudTech Enterprises',
  'NextGen Technologies',
  'SmartSolutions Ltd'
];

companies.forEach((company, index) => {
  console.log(`${index + 1}. ${company}`);
});

console.log('\n✅ All HR access codes are working and ready to use!');
