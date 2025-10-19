# User Guide

## Table of Contents

1. [Getting Started](#getting-started)
2. [Document Upload](#document-upload)
3. [Using Document Groups](#using-document-groups)
4. [Chat Interface](#chat-interface)
5. [Selective RAG](#selective-rag)
6. [Upgrading to Premium](#upgrading-to-premium)
7. [Managing Subscription](#managing-subscription)
8. [Troubleshooting](#troubleshooting)

## Getting Started

### Registration

1. Visit the application URL
2. Click "Sign Up" or "Registrarse"
3. Fill in your information:
   - Email address
   - Password (minimum 8 characters)
   - Full name
   - Company name
4. Click "Create Account"
5. Check your email for verification (if enabled)

### Login

1. Click "Sign In" or "Iniciar Sesión"
2. Enter your email and password
3. Click "Login"
4. You'll be redirected to the chat interface

### Language Selection

The application supports both English and Spanish:
- Click the language selector in the top navigation bar
- Choose your preferred language
- The interface will update immediately

## Document Upload

### Supported File Types

- PDF documents
- Microsoft Word documents (.doc, .docx)
- Plain text files (.txt)
- Image files with text (PNG, JPG) - will be OCR processed

### Upload Process

1. Navigate to the **Documents** section using the sidebar
2. Click "Upload Document" or drag and drop files
3. Select the files you want to upload
4. Wait for processing (you'll see progress indicators)
5. Documents will be automatically processed and indexed for search

### Processing Status

- **Processing**: The document is being analyzed and indexed
- **Completed**: Ready for use in chat
- **Failed**: There was an error processing the document

### File Size Limits

- **Free Trial**: 15 documents, 50MB per file
- **Premium**: 100 documents, 100MB per file
- **Enterprise**: Unlimited documents, 500MB per file

## Using Document Groups

Document groups help you organize your documents for better retrieval and control.

### Creating a Group

1. Go to the **Documents** section
2. Click "+ New Group" button
3. Fill in group details:
   - **Name**: A descriptive name (e.g., "Marketing Materials")
   - **Description**: Optional description of what's in the group
   - **Color**: Choose a color for visual organization
   - **Icon**: Select an icon to represent the group
4. Click "Create Group"

### Assigning Documents to Groups

#### Single Document Assignment

1. Select the document checkbox
2. Click "Add to Group"
3. Choose the group from the dropdown
4. Click "Assign"

#### Bulk Assignment

1. Select multiple documents using checkboxes
2. Click "Add Selected to Group"
3. Choose the target group
4. Click "Assign"

### Managing Groups

#### Editing a Group

1. Find the group in the Documents section
2. Click the edit icon (pencil)
3. Modify name, description, color, or icon
4. Click "Save Changes"

#### Deleting a Group

1. Click the delete icon (trash can) next to the group
2. Confirm deletion in the popup
3. **Note**: This only deletes the group, not the documents

#### Filtering by Groups

1. Use the group filter dropdown in Documents
2. Select a specific group to see only those documents
3. Select "All Documents" to see everything

### Best Practices

- Create logical groups based on document purpose (e.g., "Financial Reports", "Marketing Plans")
- Use descriptive names that will be clear when selecting groups in chat
- Assign documents to multiple groups if they serve multiple purposes
- Keep groups manageable (aim for 5-15 documents per group for optimal results)

## Chat Interface

### Starting a Conversation

1. You're automatically taken to chat after login
2. Type your question in the chat input field
3. Press Enter or click the send button
4. The AI will analyze your documents and provide a response

### Chat Features

#### New Chat Sessions

- Click the "New Chat" button in the sidebar
- Each conversation is saved separately
- You can have multiple chat sessions for different topics

#### Recent Sessions

- View your recent chat sessions in the sidebar
- Click on any session to continue the conversation
- Sessions show the last message preview

#### Message History

- All messages are saved and can be reviewed
- Scroll through previous conversations
- Search within conversations (coming soon)

### Response Features

#### Citations

When the AI provides information from your documents:
- You'll see citation numbers or links
- Click citations to see the source document
- Citations show which document provided the information

#### Follow-up Questions

- Ask follow-up questions for clarification
- The AI maintains context within the conversation
- Reference previous parts of the conversation naturally

## Selective RAG

Selective RAG (Retrieval-Augmented Generation) allows you to control which documents the AI uses when answering your questions.

### Using Group Selection

1. Look for the group selector above the chat input
2. Default setting: "All Documents" (searches everything)
3. Click the dropdown to see available groups
4. Select one or more groups to limit the search scope

### Single Group Selection

- Choose one specific group to focus your questions
- Example: Select "Financial Reports" group for finance-related questions
- The AI will only use documents from that group

### Multiple Group Selection

- Select multiple groups when you need information from different areas
- Example: Select both "Marketing" and "Sales" groups for campaign analysis
- The AI will search across all selected groups

### When to Use Selective RAG

- **Specific Topics**: When you know exactly which documents contain relevant information
- **Reduced Noise**: Get more focused answers by excluding unrelated documents
- **Privacy**: Keep certain document groups separate for different team members
- **Efficiency**: Faster responses when searching smaller document sets

### Changing Selection Mid-Conversation

- You can change group selection at any time
- The AI will use the new selection for subsequent questions
- Previous messages in the conversation remain unchanged

## Upgrading to Premium

### Premium Benefits

- **100 Documents**: Upload and manage up to 100 documents
- **1,000 Messages per Month**: Increased chat message limits
- **Larger File Sizes**: Upload files up to 100MB
- **Priority Support**: Faster response times for support requests
- **Advanced Features**: Access to beta features and early releases

### Upgrade Process

1. Go to your **Profile** page
2. Look for subscription status (should show "Trial" if on free plan)
3. Click "Upgrade to Premium" button
4. You'll be redirected to secure Stripe checkout
5. Enter payment information:
   - Credit/debit card
   - Billing address
6. Review subscription details
7. Click "Pay" or "Subscribe"
8. Wait for payment processing
9. You'll be redirected back to the application with Premium status

### Payment Security

- All payments are processed through Stripe
- Your payment information is never stored on our servers
- PCI compliant payment processing
- SSL encryption for all transactions

### Accepted Payment Methods

- Credit cards (Visa, MasterCard, American Express)
- Debit cards
- Digital wallets (Apple Pay, Google Pay)

### Subscription Management

After upgrading:
- Your subscription auto-renews monthly
- You can cancel anytime
- You'll receive email receipts for all payments
- Access to customer portal for payment management

## Managing Subscription

### Viewing Subscription Status

1. Go to **Profile** page
2. Your subscription status is displayed prominently:
   - **Trial**: Free plan with limited features
   - **Premium**: Active paid subscription
   - **Cancelled**: Subscription will end at next billing date

### Updating Payment Method

1. In Profile, click "Manage Subscription"
2. You'll be taken to Stripe Customer Portal
3. Click "Update payment method"
4. Enter new payment details
5. Save changes

### Changing Subscription Plan

1. Click "Manage Subscription" in Profile
2. In Customer Portal, view available plans
3. Select your desired plan
4. Follow the upgrade/downgrade process

### Canceling Subscription

1. Go to Profile and click "Manage Subscription"
2. In Customer Portal, find the subscription section
3. Click "Cancel subscription"
4. Choose cancellation reason (optional)
5. Confirm cancellation

#### What Happens When You Cancel

- You keep Premium features until the end of your billing period
- No immediate loss of access
- You can reactivate anytime before the period ends
- After cancellation, you'll return to Trial limits

### Downloading Invoices

1. Access Customer Portal via "Manage Subscription"
2. Go to "Billing" or "Invoices" section
3. Download PDF invoices for any payment
4. Invoices are also emailed to your account email

## Troubleshooting

### Common Issues

#### Document Upload Fails

**Problem**: Document won't upload or shows error
**Solutions**:
- Check file size (under limit for your plan)
- Verify file format is supported
- Try refreshing the page and uploading again
- Check your internet connection

#### AI Responses Are Irrelevant

**Problem**: Answers don't match your documents
**Solutions**:
- Try using Selective RAG with specific document groups
- Re-upload documents if processing failed
- Check if documents were processed successfully
- Use more specific questions

#### Can't Find Documents in Search

**Problem**: Search doesn't return expected results
**Solutions**:
- Verify documents are fully processed (check status)
- Try different keywords or phrases
- Check if documents are in the correct groups
- Ensure documents contain searchable text

#### Payment Issues

**Problem**: Credit card declined or payment fails
**Solutions**:
- Verify card details are correct
- Check if card supports online payments
- Try a different payment method
- Contact your bank if issues persist

#### Login Problems

**Problem**: Can't access your account
**Solutions**:
- Use "Forgot Password" to reset password
- Check email address spelling
- Clear browser cache and cookies
- Try a different browser

### Getting Help

#### Support Channels

1. **In-App Support**: Use the contact form in the application
2. **Email**: support@asistente-ejecutivo.com
3. **Documentation**: Check this user guide first

#### When Contacting Support

Please include:
- Your account email
- Description of the issue
- Steps to reproduce the problem
- Screenshots if applicable
- Browser and device information

#### Premium Support

Premium users get:
- Priority email response (within 24 hours)
- Direct support channel access
- Advanced troubleshooting assistance

### Tips for Best Results

#### Document Preparation

- Use high-quality PDFs when possible
- Ensure text is selectable (not images of text)
- Remove unnecessary pages before uploading
- Use clear file names for easy identification

#### Effective Chat Usage

- Be specific in your questions
- Provide context when asking complex questions
- Use follow-up questions to dive deeper
- Reference specific documents when needed

#### Group Organization

- Create logical group hierarchies
- Use consistent naming conventions
- Regularly review and clean up unused groups
- Assign new documents to appropriate groups immediately

---

**Last Updated**: October 17, 2025

For the latest updates and additional help, visit our support portal or contact our team directly.