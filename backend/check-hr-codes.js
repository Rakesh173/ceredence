const mongoose = require('mongoose');
const Company = require('./models/Company');
require('dotenv').config();

async function checkHRCodes() {
  try {
    console.log('🚀 Starting HR Access Code Management Script...');
    console.log('📡 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB successfully!');
    
    console.log('🔍 Checking existing companies...');
    const companies = await Company.find({ isActive: true });
    
    if (companies.length === 0) {
      console.log('📝 No companies found. Creating 30 sample companies...');
      console.log('🏢 Adding major tech companies and startups...');
      
      const sampleCompanies = [
        {
          name: 'Microsoft Corporation',
          description: 'Technology company specializing in software, services, and solutions',
          industry: 'Technology',
          size: '1000+',
          domain: 'microsoft.com'
        },
        {
          name: 'Google LLC',
          description: 'Multinational technology company focusing on Internet-related services',
          industry: 'Technology',
          size: '1000+',
          domain: 'google.com'
        },
        {
          name: 'Apple Inc.',
          description: 'Technology company that designs and manufactures consumer electronics',
          industry: 'Technology',
          size: '1000+',
          domain: 'apple.com'
        },
        {
          name: 'Amazon Web Services',
          description: 'Cloud computing and web services provider',
          industry: 'Technology',
          size: '1000+',
          domain: 'amazon.com'
        },
        {
          name: 'Meta Platforms',
          description: 'Social media and virtual reality technology company',
          industry: 'Technology',
          size: '1000+',
          domain: 'meta.com'
        },
        {
          name: 'Tesla Inc.',
          description: 'Electric vehicle and clean energy company',
          industry: 'Automotive',
          size: '1000+',
          domain: 'tesla.com'
        },
        {
          name: 'Netflix Inc.',
          description: 'Streaming entertainment service provider',
          industry: 'Entertainment',
          size: '1000+',
          domain: 'netflix.com'
        },
        {
          name: 'Spotify Technology',
          description: 'Audio streaming and media services provider',
          industry: 'Entertainment',
          size: '1000+',
          domain: 'spotify.com'
        },
        {
          name: 'Uber Technologies',
          description: 'Mobility and delivery technology platform',
          industry: 'Transportation',
          size: '1000+',
          domain: 'uber.com'
        },
        {
          name: 'Airbnb Inc.',
          description: 'Online marketplace for short-term homestays and experiences',
          industry: 'Hospitality',
          size: '1000+',
          domain: 'airbnb.com'
        },
        {
          name: 'Stripe Inc.',
          description: 'Financial technology company for online payments',
          industry: 'Fintech',
          size: '1000+',
          domain: 'stripe.com'
        },
        {
          name: 'Shopify Inc.',
          description: 'E-commerce platform for online stores and retail point-of-sale systems',
          industry: 'E-commerce',
          size: '1000+',
          domain: 'shopify.com'
        },
        {
          name: 'Zoom Video Communications',
          description: 'Video communications and collaboration platform',
          industry: 'Technology',
          size: '1000+',
          domain: 'zoom.us'
        },
        {
          name: 'Slack Technologies',
          description: 'Business communication and collaboration platform',
          industry: 'Technology',
          size: '1000+',
          domain: 'slack.com'
        },
        {
          name: 'Salesforce Inc.',
          description: 'Cloud-based customer relationship management platform',
          industry: 'Technology',
          size: '1000+',
          domain: 'salesforce.com'
        },
        {
          name: 'Oracle Corporation',
          description: 'Computer technology corporation specializing in database software',
          industry: 'Technology',
          size: '1000+',
          domain: 'oracle.com'
        },
        {
          name: 'IBM Corporation',
          description: 'Multinational technology and consulting corporation',
          industry: 'Technology',
          size: '1000+',
          domain: 'ibm.com'
        },
        {
          name: 'Intel Corporation',
          description: 'Technology company specializing in semiconductor chips',
          industry: 'Technology',
          size: '1000+',
          domain: 'intel.com'
        },
        {
          name: 'NVIDIA Corporation',
          description: 'Technology company specializing in graphics processing units',
          industry: 'Technology',
          size: '1000+',
          domain: 'nvidia.com'
        },
        {
          name: 'Adobe Inc.',
          description: 'Multinational computer software company',
          industry: 'Technology',
          size: '1000+',
          domain: 'adobe.com'
        },
        {
          name: 'PayPal Holdings',
          description: 'Financial technology company operating online payment systems',
          industry: 'Fintech',
          size: '1000+',
          domain: 'paypal.com'
        },
        {
          name: 'Square Inc.',
          description: 'Financial services and digital payments company',
          industry: 'Fintech',
          size: '1000+',
          domain: 'squareup.com'
        },
        {
          name: 'Twitter Inc.',
          description: 'Social media platform for microblogging and social networking',
          industry: 'Social Media',
          size: '1000+',
          domain: 'twitter.com'
        },
        {
          name: 'LinkedIn Corporation',
          description: 'Business and employment-oriented social networking service',
          industry: 'Social Media',
          size: '1000+',
          domain: 'linkedin.com'
        },
        {
          name: 'GitHub Inc.',
          description: 'Web-based platform for version control and collaboration',
          industry: 'Technology',
          size: '1000+',
          domain: 'github.com'
        },
        {
          name: 'Docker Inc.',
          description: 'Containerization platform for software development',
          industry: 'Technology',
          size: '201-500',
          domain: 'docker.com'
        },
        {
          name: 'MongoDB Inc.',
          description: 'Database software company specializing in NoSQL databases',
          industry: 'Technology',
          size: '1000+',
          domain: 'mongodb.com'
        },
        {
          name: 'Atlassian Corporation',
          description: 'Software company that develops products for software developers',
          industry: 'Technology',
          size: '1000+',
          domain: 'atlassian.com'
        },
        {
          name: 'Twilio Inc.',
          description: 'Cloud communications platform for software developers',
          industry: 'Technology',
          size: '1000+',
          domain: 'twilio.com'
        },
        {
          name: 'Okta Inc.',
          description: 'Identity and access management company',
          industry: 'Cybersecurity',
          size: '1000+',
          domain: 'okta.com'
        }
      ];
      
      console.log('⏳ Creating companies in database...');
      for (let i = 0; i < sampleCompanies.length; i++) {
        const companyData = sampleCompanies[i];
        const company = new Company(companyData);
        await company.save();
        console.log(`✅ [${i + 1}/${sampleCompanies.length}] Created: ${company.name} - HR Code: ${company.hrAccessCode}`);
      }
      console.log('🎉 All companies created successfully!');
    } else {
      console.log(`📊 Found ${companies.length} existing companies:`);
      console.log('=' .repeat(60));
      companies.forEach((company, index) => {
        console.log(`🏢 [${index + 1}] ${company.name}`);
        console.log(`   Industry: ${company.industry || 'Not set'}`);
        console.log(`   Size: ${company.size || 'Not set'}`);
        console.log(`   Domain: ${company.domain || 'Not set'}`);
        console.log(`   HR Code: ${company.hrAccessCode.substring(0, 2)}****** (masked)`);
        console.log('   ' + '-'.repeat(50));
      });
      
      console.log('\n⚠️  SECURITY NOTE: HR Access Codes are masked for security.');
      console.log('   To get the full code, use the HR login endpoint or check the database directly.');
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    console.log('🔌 Disconnecting from MongoDB...');
    await mongoose.disconnect();
    console.log('✅ Script completed successfully!');
  }
}

checkHRCodes();
