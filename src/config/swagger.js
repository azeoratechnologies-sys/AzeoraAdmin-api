const swaggerJsdoc = require('swagger-jsdoc');
const path = require('path');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'AzeoraCRM Admin API',
      version: '1.0.0',
      description: 'API documentation for AzeoraCRM Admin Backend',
    },
    servers: [
      {
        url: 'http://localhost:4029/api',
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
  apis: [path.join(__dirname, '../routes/*.js')], // Absolute path so it works on Render
};

const specs = swaggerJsdoc(options);

module.exports = specs;
